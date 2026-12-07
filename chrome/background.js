if (typeof importScripts === "function" && typeof globalThis.VaultCrypto === "undefined") {
  importScripts("vault.js");
}

(function () {
  "use strict";

  const V = globalThis.VaultCrypto;
  const extAPI = V.extAPI;
  const HUJI_URL_PATTERN = /^https:\/\/idp\.cc\.huji\.ac\.il\/simplesaml\/module\.php\/hujicc\//i;
  const SESSION_KEYS = ["dekB64", "expiresAt", "enrollGraceUntil", "settingsGraceUntil"];
  const AUTO_LOCK_AFTER_LOGIN = -1;
  const SETTINGS_AFTER_LOGIN_GRACE_MS = 30 * 1000;

  const openOptionsPorts = new Set();
  const openEnrollPorts = new Set();
  let graceExpiryTimer = null;

  function scheduleGraceExpiryCheck(delayMs) {
    if (graceExpiryTimer) {
      clearTimeout(graceExpiryTimer);
      graceExpiryTimer = null;
    }
    graceExpiryTimer = setTimeout(() => {
      graceExpiryTimer = null;
      syncBadgeWithState().catch(() => {});
    }, Math.max(250, delayMs));
  }

  function isValidAutoLockMinutes(val) {
    return typeof val === "number" && Number.isFinite(val) && (val === AUTO_LOCK_AFTER_LOGIN || val >= 0);
  }

  // Ensure content scripts can never access storage.session directly (MV3)
  if (
    extAPI.storage &&
    extAPI.storage.session &&
    typeof extAPI.storage.session.setAccessLevel === "function"
  ) {
    try {
      const p = extAPI.storage.session.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (_) {
      // Ignore if unsupported
    }
  }

  function isHujiLoginSender(sender) {
    return Boolean(sender && typeof sender.url === "string" && HUJI_URL_PATTERN.test(sender.url));
  }

  function isTrustedExtensionSender(sender) {
    if (!sender || sender.id !== extAPI.runtime.id) return false;
    const extPrefix = extAPI.runtime.getURL("");
    if (sender.url) {
      return sender.url.startsWith(extPrefix);
    }
    return !sender.tab;
  }

  async function updateBadge(isLocked) {
    const actionAPI = extAPI.action || extAPI.browserAction;
    if (!actionAPI || typeof actionAPI.setBadgeText !== "function") return;
    try {
      const text = isLocked ? "🔒" : "";
      const p1 = actionAPI.setBadgeText({ text });
      if (p1 && typeof p1.catch === "function") p1.catch(() => {});
      if (isLocked && typeof actionAPI.setBadgeBackgroundColor === "function") {
        const p2 = actionAPI.setBadgeBackgroundColor({ color: "#d97706" });
        if (p2 && typeof p2.catch === "function") p2.catch(() => {});
      }
    } catch (_) {
      // Ignore badge API differences (e.g. mobile Safari)
    }
  }

  async function loadStoredMeta() {
    return V.storageLocalGet({
      enabled: true,
      autoSave: true,
      language: "",
      theme: "system",
      vaultEncrypted: false,
      vaultConfig: null,
      idNumber: "",
      mailAddress: "",
      prefix: "",
      secret: ""
    });
  }

  async function getActiveSessionDEK() {
    const session = await V.storageSessionGet({ dekB64: "", expiresAt: 0 });
    if (!session.dekB64) {
      return null;
    }
    if (session.expiresAt > 0 && Date.now() >= session.expiresAt) {
      await V.storageSessionRemove(SESSION_KEYS);
      await updateBadge(true);
      return null;
    }
    try {
      return await V.importDEKBase64(session.dekB64);
    } catch (_) {
      await V.storageSessionRemove(SESSION_KEYS);
      await updateBadge(true);
      return null;
    }
  }

  async function storeSessionDEK(dek, autoLockMinutes, options = {}) {
    const dekB64 = await V.exportDEKBase64(dek);
    const mins = isValidAutoLockMinutes(autoLockMinutes) ? autoLockMinutes : 60;
    const settingsGrace = Boolean(options && options.settingsGrace);
    let expiresAt;
    let settingsGraceUntil = 0;

    if (mins === AUTO_LOCK_AFTER_LOGIN) {
      if (settingsGrace) {
        settingsGraceUntil = Date.now() + SETTINGS_AFTER_LOGIN_GRACE_MS;
        // Keep unlocked while settings is open; otherwise stay valid for 30s
        expiresAt =
          openOptionsPorts.size > 0 ? Date.now() + 5 * 60000 : settingsGraceUntil;
        scheduleGraceExpiryCheck(SETTINGS_AFTER_LOGIN_GRACE_MS + 300);
      } else {
        // Unlocked for a HUJI login: locks right after GET_FILL_DATA serves credentials
        expiresAt = Date.now() + 5 * 60000;
      }
    } else {
      expiresAt = mins > 0 ? Date.now() + mins * 60000 : 0;
    }

    await V.storageSessionSet({ dekB64, expiresAt, settingsGraceUntil });
    activeUnlockWindowId = null;
    await updateBadge(false);
  }

  async function extendSessionWhileOptionsOpen() {
    const meta = await loadStoredMeta();
    if (!meta.vaultEncrypted || !meta.vaultConfig) return;
    if (meta.vaultConfig.autoLockMinutes !== AUTO_LOCK_AFTER_LOGIN) return;
    const dek = await getActiveSessionDEK();
    if (!dek) return;
    await V.storageSessionSet({
      expiresAt: Date.now() + 5 * 60000,
      settingsGraceUntil: Date.now() + SETTINGS_AFTER_LOGIN_GRACE_MS
    });
  }

  async function lockIfAfterEveryLogin(ignoreEnrollGrace = false, options = {}) {
    const meta = await loadStoredMeta();
    if (!meta.vaultEncrypted || !meta.vaultConfig) return;
    if (meta.vaultConfig.autoLockMinutes !== AUTO_LOCK_AFTER_LOGIN) return;
    if (openOptionsPorts.size > 0 || openEnrollPorts.size > 0) return;

    const session = await V.storageSessionGet({
      dekB64: "",
      expiresAt: 0,
      enrollGraceUntil: 0,
      settingsGraceUntil: 0
    });

    if (!ignoreEnrollGrace && session.enrollGraceUntil && Date.now() < session.enrollGraceUntil) {
      return;
    }

    if (!session.dekB64) {
      return;
    }

    if (session.expiresAt > 0 && Date.now() >= session.expiresAt) {
      await clearSessionDEK(true);
      return;
    }

    // When closing/losing focus from the settings UI, keep the unlock valid for 30s
    if (options && options.allowSettingsGrace) {
      const until = Date.now() + SETTINGS_AFTER_LOGIN_GRACE_MS;
      await V.storageSessionSet({ expiresAt: until, settingsGraceUntil: until });
      scheduleGraceExpiryCheck(SETTINGS_AFTER_LOGIN_GRACE_MS + 300);
      return;
    }

    await clearSessionDEK(true);
  }

  async function clearSessionDEK(vaultEncrypted) {
    if (graceExpiryTimer) {
      clearTimeout(graceExpiryTimer);
      graceExpiryTimer = null;
    }
    await V.storageSessionRemove(SESSION_KEYS);
    await updateBadge(Boolean(vaultEncrypted));
  }

  async function syncBadgeWithState() {
    const meta = await loadStoredMeta();
    if (!meta.vaultEncrypted || !meta.vaultConfig) {
      await updateBadge(false);
      return;
    }
    const dek = await getActiveSessionDEK();
    await updateBadge(!dek);
  }

  let activeUnlockWindowId = null;

  async function openUnlockWindow() {
    const url = extAPI.runtime.getURL("unlock.html?mode=unlock");

    // If an unlock popup window is already open, focus it instead of spawning duplicates
    if (
      activeUnlockWindowId !== null &&
      extAPI.windows &&
      typeof extAPI.windows.update === "function"
    ) {
      try {
        if (V.isBrowserNamespace) {
          await extAPI.windows.update(activeUnlockWindowId, { focused: true });
        } else {
          await new Promise((resolve, reject) => {
            extAPI.windows.update(activeUnlockWindowId, { focused: true }, (win) => {
              const err = extAPI.runtime && extAPI.runtime.lastError;
              if (err || !win) reject(err || new Error("No window"));
              else resolve(win);
            });
          });
        }
        return;
      } catch (_) {
        activeUnlockWindowId = null;
      }
    }

    if (extAPI.windows && typeof extAPI.windows.create === "function") {
      try {
        let win;
        if (V.isBrowserNamespace) {
          win = await extAPI.windows.create({
            url,
            type: "popup",
            width: 420,
            height: 440
          });
        } else {
          win = await new Promise((resolve, reject) => {
            extAPI.windows.create(
              { url, type: "popup", width: 420, height: 440, focused: true },
              (created) => {
                const err = extAPI.runtime && extAPI.runtime.lastError;
                if (err) reject(new Error(err.message));
                else resolve(created);
              }
            );
          });
        }
        if (win && typeof win.id === "number") {
          activeUnlockWindowId = win.id;
        }
        return;
      } catch (_) {
        // Fall back to tab creation (e.g. mobile Safari / Android Firefox)
      }
    }

    if (extAPI.tabs && typeof extAPI.tabs.create === "function") {
      if (V.isBrowserNamespace) {
        await extAPI.tabs.create({ url });
      } else {
        await new Promise((resolve) => {
          extAPI.tabs.create({ url }, () => resolve());
        });
      }
    }
  }

  function queryAllTabs() {
    if (!extAPI.tabs || typeof extAPI.tabs.query !== "function") {
      return Promise.resolve([]);
    }
    if (V.isBrowserNamespace) {
      return Promise.resolve(extAPI.tabs.query({})).then(
        (tabs) => (Array.isArray(tabs) ? tabs : []),
        () => []
      );
    }
    return new Promise((resolve) => {
      try {
        extAPI.tabs.query({}, (tabs) => {
          resolve(Array.isArray(tabs) ? tabs : []);
        });
      } catch (_) {
        resolve([]);
      }
    });
  }

  function notifyExtensionViews() {
    try {
      if (V.isBrowserNamespace) {
        const p = extAPI.runtime.sendMessage({ type: "VAULT_STATE_CHANGED" });
        if (p && typeof p.catch === "function") p.catch(() => {});
      } else {
        extAPI.runtime.sendMessage({ type: "VAULT_STATE_CHANGED" }, () => {
          void (extAPI.runtime && extAPI.runtime.lastError);
        });
      }
    } catch (_) {
      // No extension views currently open
    }
  }

  async function notifyContentScripts() {
    const tabs = await queryAllTabs();
    for (const tab of tabs) {
      if (!tab || typeof tab.id !== "number") continue;
      try {
        if (V.isBrowserNamespace) {
          const p = extAPI.tabs.sendMessage(tab.id, { type: "REFILL_FIELDS" });
          if (p && typeof p.catch === "function") p.catch(() => {});
        } else {
          extAPI.tabs.sendMessage(tab.id, { type: "REFILL_FIELDS" }, () => {
            // Consume chrome.runtime.lastError silently for non-HUJI tabs
            void (extAPI.runtime && extAPI.runtime.lastError);
          });
        }
      } catch (_) {
        // Ignore
      }
    }
  }

  async function resolveCredentials(meta) {
    if (!meta.vaultEncrypted || !meta.vaultConfig) {
      return {
        locked: false,
        credentials: {
          idNumber: meta.idNumber || "",
          mailAddress: meta.mailAddress || "",
          prefix: meta.prefix || "",
          secret: meta.secret || ""
        }
      };
    }

    const dek = await getActiveSessionDEK();
    if (!dek) {
      return { locked: true, credentials: null };
    }

    try {
      const decrypted = await V.decryptJsonWithDEK(dek, meta.vaultConfig.vault);
      return {
        locked: false,
        dek,
        credentials: {
          idNumber: decrypted.idNumber || "",
          mailAddress: decrypted.mailAddress || "",
          prefix: decrypted.prefix || "",
          secret: decrypted.secret || ""
        }
      };
    } catch (_) {
      await clearSessionDEK(true);
      return { locked: true, credentials: null };
    }
  }

  async function handleMessage(msg, sender) {
    if (!msg || typeof msg.type !== "string") {
      return { ok: false, error: "Invalid message" };
    }

    // 1. Content-script endpoint: strictly returns only ephemeral OTP, never the raw TOTP secret
    if (msg.type === "GET_FILL_DATA") {
      if (!isHujiLoginSender(sender)) {
        return { ok: false, error: "Unauthorized sender" };
      }

      const meta = await loadStoredMeta();
      if (meta.enabled === false) {
        return { ok: true, enabled: false, locked: false };
      }

      const resolved = await resolveCredentials(meta);
      if (resolved.locked) {
        await updateBadge(true);
        return {
          ok: true,
          enabled: true,
          locked: true,
          hasPasskey: Boolean(meta.vaultConfig && meta.vaultConfig.passkeySlot),
          language: meta.language || "",
          theme: meta.theme || "system"
        };
      }

      const { idNumber, mailAddress, prefix, secret } = resolved.credentials;
      const currentWindow = Math.floor(Date.now() / 30000);
      let passwordValue = "";

      if (secret) {
        try {
          const otp = await V.generateTOTP(secret, currentWindow);
          passwordValue = (prefix || "") + otp;
        } catch (err) {
          return {
            ok: true,
            enabled: true,
            locked: false,
            idNumber,
            mailAddress,
            passwordValue: "",
            window: currentWindow,
            otpError: err && err.message ? err.message : "Invalid TOTP secret"
          };
        }
      }

      if (
        meta.vaultEncrypted &&
        meta.vaultConfig &&
        meta.vaultConfig.autoLockMinutes === AUTO_LOCK_AFTER_LOGIN &&
        openOptionsPorts.size === 0 &&
        openEnrollPorts.size === 0 &&
        (passwordValue || idNumber || mailAddress)
      ) {
        const session = await V.storageSessionGet({ settingsGraceUntil: 0 });
        if (!session.settingsGraceUntil || Date.now() >= session.settingsGraceUntil) {
          // Lock immediately after serving ephemeral credentials for this login
          await clearSessionDEK(true);
        }
      }

      return {
        ok: true,
        enabled: true,
        locked: false,
        idNumber,
        mailAddress,
        passwordValue,
        window: currentWindow
      };
    }

    // 1b. Content-script endpoint: open isolated unlock.html window when user clicks Unlock on HUJI login page
    if (msg.type === "OPEN_UNLOCK_WINDOW") {
      if (!isHujiLoginSender(sender)) {
        return { ok: false, error: "Unauthorized sender" };
      }
      const meta = await loadStoredMeta();
      if (!meta.vaultEncrypted || !meta.vaultConfig) {
        return { ok: true, alreadyUnlocked: true };
      }
      const dek = await getActiveSessionDEK();
      if (dek) {
        notifyContentScripts().catch(() => {});
        return { ok: true, alreadyUnlocked: true };
      }
      await openUnlockWindow();
      return { ok: true };
    }

    // 2. All other endpoints are strictly restricted to trusted extension pages (options.html, unlock.html)
    if (!isTrustedExtensionSender(sender)) {
      return { ok: false, error: "Unauthorized extension request" };
    }

    const meta = await loadStoredMeta();

    switch (msg.type) {
      case "GET_STATE": {
        const resolved = await resolveCredentials(meta);
        await updateBadge(Boolean(meta.vaultEncrypted && resolved.locked));
        return {
          ok: true,
          enabled: meta.enabled !== false,
          autoSave: meta.autoSave !== false,
          language: meta.language || "",
          theme: meta.theme || "system",
          vaultEncrypted: Boolean(meta.vaultEncrypted && meta.vaultConfig),
          locked: resolved.locked,
          hasPasskey: Boolean(meta.vaultConfig && meta.vaultConfig.passkeySlot),
          autoLockMinutes:
            meta.vaultConfig && typeof meta.vaultConfig.autoLockMinutes === "number"
              ? meta.vaultConfig.autoLockMinutes
              : 60,
          credentials: resolved.credentials
        };
      }

      case "GET_UNLOCK_CONTEXT": {
        const vaultEncrypted = Boolean(meta.vaultEncrypted && meta.vaultConfig);
        if (!vaultEncrypted) {
          return {
            ok: true,
            vaultEncrypted: false,
            locked: false,
            passkeySlot: null,
            dekB64: "",
            language: meta.language || "",
            theme: meta.theme || "system"
          };
        }
        const dek = await getActiveSessionDEK();
        const dekB64 = dek ? await V.exportDEKBase64(dek) : "";
        return {
          ok: true,
          vaultEncrypted: true,
          locked: !dek,
          passkeySlot: meta.vaultConfig.passkeySlot || null,
          dekB64,
          language: meta.language || "",
          theme: meta.theme || "system"
        };
      }

      case "SET_PREFERENCES": {
        const updates = {};
        if (msg.language === "en" || msg.language === "he") {
          updates.language = msg.language;
        }
        if (msg.theme === "system" || msg.theme === "light" || msg.theme === "dark") {
          updates.theme = msg.theme;
        }
        if (typeof msg.autoSave === "boolean") {
          updates.autoSave = msg.autoSave;
        }
        if (Object.keys(updates).length > 0) {
          await V.storageLocalSet(updates);
          notifyExtensionViews();
          if ("language" in updates || "theme" in updates) {
            notifyContentScripts().catch(() => {});
          }
        }
        return { ok: true, ...updates };
      }

      case "SET_ENABLED": {
        const enabled = Boolean(msg.enabled);
        await V.storageLocalSet({ enabled });
        notifyContentScripts().catch(() => {});
        return { ok: true, enabled };
      }

      case "SAVE_CREDENTIALS": {
        const enabled = typeof msg.enabled === "boolean" ? msg.enabled : meta.enabled !== false;
        const idNumber = typeof msg.idNumber === "string" ? msg.idNumber.trim() : "";
        const mailAddress = typeof msg.mailAddress === "string" ? msg.mailAddress.trim() : "";
        const prefix = typeof msg.prefix === "string" ? msg.prefix : "";
        const secret = typeof msg.secret === "string" ? V.extractSecretFromPayload(msg.secret) : "";

        if (secret) {
          V.base32ToBytes(secret); // Throws on invalid Base32
        }

        if (meta.vaultEncrypted && meta.vaultConfig) {
          const dek = await getActiveSessionDEK();
          if (!dek) {
            return { ok: false, error: "Vault is locked. Unlock before saving settings." };
          }
          const encryptedVault = await V.encryptJsonWithDEK(dek, {
            idNumber,
            mailAddress,
            prefix,
            secret
          });
          const nextConfig = { ...meta.vaultConfig, vault: encryptedVault };
          await V.storageLocalSet({ enabled, vaultConfig: nextConfig });
          await V.storageLocalRemove(["idNumber", "mailAddress", "prefix", "secret"]);
        } else {
          await V.storageLocalSet({ enabled, idNumber, mailAddress, prefix, secret });
        }

        notifyContentScripts().catch(() => {});
        return { ok: true, secret, mailAddress };
      }

      case "CLEAR_CREDENTIALS": {
        if (meta.vaultEncrypted && meta.vaultConfig) {
          const dek = await getActiveSessionDEK();
          if (!dek) {
            return { ok: false, error: "Vault is locked." };
          }
          const encryptedVault = await V.encryptJsonWithDEK(dek, {
            idNumber: "",
            mailAddress: "",
            prefix: "",
            secret: ""
          });
          const nextConfig = { ...meta.vaultConfig, vault: encryptedVault };
          await V.storageLocalSet({ vaultConfig: nextConfig });
          await V.storageLocalRemove(["idNumber", "mailAddress", "prefix", "secret"]);
        } else {
          await V.storageLocalRemove(["idNumber", "mailAddress", "prefix", "secret"]);
        }
        notifyContentScripts().catch(() => {});
        return { ok: true };
      }

      case "ENABLE_VAULT": {
        const password = typeof msg.password === "string" ? msg.password : "";
        if (password.length < 6) {
          return { ok: false, error: "Master password must be at least 6 characters." };
        }
        const autoLockMinutes = isValidAutoLockMinutes(msg.autoLockMinutes)
          ? msg.autoLockMinutes
          : 60;

        const creds = msg.credentials || {
          idNumber: meta.idNumber || "",
          mailAddress: meta.mailAddress || "",
          prefix: meta.prefix || "",
          secret: meta.secret || ""
        };
        const cleanSecret = creds.secret ? V.extractSecretFromPayload(creds.secret) : "";
        if (cleanSecret) {
          V.base32ToBytes(cleanSecret);
        }

        const dek = await V.generateDEK();
        const encryptedVault = await V.encryptJsonWithDEK(dek, {
          idNumber: (creds.idNumber || "").trim(),
          mailAddress: (creds.mailAddress || "").trim(),
          prefix: creds.prefix || "",
          secret: cleanSecret
        });
        const passwordSlot = await V.createPasswordSlot(dek, password);
        const vaultConfig = {
          version: 1,
          autoLockMinutes,
          vault: encryptedVault,
          passwordSlot,
          passkeySlot: null
        };

        await V.storageLocalSet({
          enabled: meta.enabled !== false,
          vaultEncrypted: true,
          vaultConfig
        });
        // Remove all legacy plain-text credential keys immediately
        await V.storageLocalRemove(["idNumber", "mailAddress", "prefix", "secret"]);
        await storeSessionDEK(dek, autoLockMinutes, { settingsGrace: true });
        notifyContentScripts().catch(() => {});

        return { ok: true };
      }

      case "DISABLE_VAULT": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        const password = typeof msg.password === "string" ? msg.password : "";
        if (!password) {
          return { ok: false, error: "Enter your Master Password to disable Vault Lock." };
        }
        let dek;
        try {
          dek = await V.unwrapWithPassword(meta.vaultConfig.passwordSlot, password);
        } catch (_) {
          return { ok: false, error: "Incorrect Master Password." };
        }
        const decrypted = await V.decryptJsonWithDEK(dek, meta.vaultConfig.vault);
        await V.storageLocalSet({
          enabled: meta.enabled !== false,
          idNumber: decrypted.idNumber || "",
          mailAddress: decrypted.mailAddress || "",
          prefix: decrypted.prefix || "",
          secret: decrypted.secret || ""
        });
        await V.storageLocalRemove(["vaultEncrypted", "vaultConfig"]);
        await clearSessionDEK(false);
        notifyContentScripts().catch(() => {});
        return { ok: true };
      }

      case "CHANGE_PASSWORD": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: false, error: "Vault Lock is not enabled." };
        }
        const currentPassword = typeof msg.currentPassword === "string" ? msg.currentPassword : "";
        const newPassword = typeof msg.newPassword === "string" ? msg.newPassword : "";
        if (newPassword.length < 6) {
          return { ok: false, error: "New password must be at least 6 characters." };
        }
        let dek;
        try {
          dek = await V.unwrapWithPassword(meta.vaultConfig.passwordSlot, currentPassword);
        } catch (_) {
          return { ok: false, error: "Current Master Password is incorrect." };
        }
        // Re-wrap the SAME DEK so any enrolled Windows Hello / Passkey slot stays valid
        const passwordSlot = await V.createPasswordSlot(dek, newPassword);
        const nextConfig = { ...meta.vaultConfig, passwordSlot };
        await V.storageLocalSet({ vaultConfig: nextConfig });
        await storeSessionDEK(dek, nextConfig.autoLockMinutes);
        return { ok: true };
      }

      case "UNLOCK_WITH_PASSWORD": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        const password = typeof msg.password === "string" ? msg.password : "";
        if (!password) {
          return { ok: false, error: "Please enter your Master Password." };
        }
        let dek;
        try {
          dek = await V.unwrapWithPassword(meta.vaultConfig.passwordSlot, password);
          // Verify DEK decrypts the vault payload
          await V.decryptJsonWithDEK(dek, meta.vaultConfig.vault);
        } catch (_) {
          return { ok: false, error: "Incorrect Master Password." };
        }
        await storeSessionDEK(dek, meta.vaultConfig.autoLockMinutes, {
          settingsGrace: msg.source === "options"
        });
        notifyContentScripts().catch(() => {});
        notifyExtensionViews();
        return { ok: true };
      }

      case "UNLOCK_WITH_DEK": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        const dekB64 = typeof msg.dekB64 === "string" ? msg.dekB64 : "";
        if (!dekB64) {
          return { ok: false, error: "Missing vault key." };
        }
        let dek;
        try {
          dek = await V.importDEKBase64(dekB64);
          await V.decryptJsonWithDEK(dek, meta.vaultConfig.vault);
        } catch (_) {
          return { ok: false, error: "Invalid vault key." };
        }
        await storeSessionDEK(dek, meta.vaultConfig.autoLockMinutes, {
          settingsGrace: msg.source === "options"
        });
        notifyContentScripts().catch(() => {});
        notifyExtensionViews();
        return { ok: true };
      }

      case "BEGIN_PASSKEY_ENROLL": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        // Short grace window while toolbar popup closes and standalone unlock.html?mode=enroll opens
        await V.storageSessionSet({ enrollGraceUntil: Date.now() + 15000 });
        return { ok: true };
      }

      case "SAVE_PASSKEY_SLOT": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: false, error: "Enable Vault Lock before adding a passkey." };
        }
        const dek = await getActiveSessionDEK();
        if (!dek) {
          return { ok: false, error: "Unlock the vault before adding a passkey." };
        }
        const slot = msg.passkeySlot;
        if (!slot || !slot.credentialId || !slot.prfSalt || !slot.iv || !slot.wrappedDek) {
          return { ok: false, error: "Invalid passkey slot data." };
        }
        const nextConfig = { ...meta.vaultConfig, passkeySlot: slot };
        await V.storageLocalSet({ vaultConfig: nextConfig });
        await V.storageSessionRemove(["enrollGraceUntil"]);
        notifyExtensionViews();
        return { ok: true };
      }

      case "REMOVE_PASSKEY_SLOT": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        const dek = await getActiveSessionDEK();
        if (!dek) {
          return { ok: false, error: "Unlock the vault first." };
        }
        const nextConfig = { ...meta.vaultConfig, passkeySlot: null };
        await V.storageLocalSet({ vaultConfig: nextConfig });
        return { ok: true };
      }

      case "SET_AUTO_LOCK": {
        if (!meta.vaultEncrypted || !meta.vaultConfig) {
          return { ok: true };
        }
        const dek = await getActiveSessionDEK();
        if (!dek) {
          return { ok: false, error: "Unlock the vault first." };
        }
        const autoLockMinutes = isValidAutoLockMinutes(msg.autoLockMinutes)
          ? msg.autoLockMinutes
          : 60;
        const nextConfig = { ...meta.vaultConfig, autoLockMinutes };
        await V.storageLocalSet({ vaultConfig: nextConfig });
        await storeSessionDEK(dek, autoLockMinutes, { settingsGrace: true });
        return { ok: true, autoLockMinutes };
      }

      case "LOCK_VAULT": {
        await clearSessionDEK(Boolean(meta.vaultEncrypted && meta.vaultConfig));
        return { ok: true };
      }

      case "RESET_VAULT": {
        await V.storageLocalRemove([
          "vaultEncrypted",
          "vaultConfig",
          "idNumber",
          "mailAddress",
          "prefix",
          "secret"
        ]);
        await clearSessionDEK(false);
        notifyContentScripts().catch(() => {});
        return { ok: true };
      }

      default:
        return { ok: false, error: `Unknown action: ${msg.type}` };
    }
  }

  // Track open settings / enroll views so "After every login" locks immediately when they close
  if (extAPI.runtime && extAPI.runtime.onConnect) {
    extAPI.runtime.onConnect.addListener((port) => {
      if (!port || !isTrustedExtensionSender(port.sender)) return;
      if (port.name === "options-view") {
        openOptionsPorts.add(port);
        extendSessionWhileOptionsOpen().catch(() => {});
        port.onDisconnect.addListener(() => {
          openOptionsPorts.delete(port);
          lockIfAfterEveryLogin(false, { allowSettingsGrace: true }).catch(() => {});
        });
      } else if (port.name === "enroll-view") {
        openEnrollPorts.add(port);
        port.onDisconnect.addListener(() => {
          openEnrollPorts.delete(port);
          V.storageSessionRemove(["enrollGraceUntil"])
            .catch(() => {})
            .then(() => lockIfAfterEveryLogin(true, { allowSettingsGrace: true }))
            .catch(() => {});
        });
      }
    });
  }

  extAPI.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg && msg.type === "VAULT_STATE_CHANGED") {
      return undefined;
    }
    const promise = handleMessage(msg, sender).catch((err) => ({
      ok: false,
      error: err && err.message ? err.message : "Unexpected error"
    }));
    if (V.isBrowserNamespace) {
      return promise;
    }
    promise.then((res) => sendResponse(res));
    return true;
  });

  if (extAPI.runtime.onStartup) {
    extAPI.runtime.onStartup.addListener(() => {
      syncBadgeWithState().catch(() => {});
    });
  }

  if (extAPI.runtime.onInstalled) {
    extAPI.runtime.onInstalled.addListener(() => {
      syncBadgeWithState().catch(() => {});
    });
  }

  syncBadgeWithState().catch(() => {});
})();
