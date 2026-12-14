(function () {
  "use strict";

  const V = globalThis.VaultCrypto;
  const I18N = globalThis.AppI18n;
  const extAPI = V.extAPI;

  // Keep a lightweight port open so background knows when settings closes (for "After every login" auto-lock)
  try {
    if (extAPI.runtime && typeof extAPI.runtime.connect === "function") {
      extAPI.runtime.connect({ name: "options-view" });
    }
  } catch (_) {
    // Ignore if unavailable
  }

  const isApplePlatform = /Mac|iPhone|iPad|iPod/i.test(
    (navigator.platform || "") + " " + (navigator.userAgent || "")
  );
  const pasteShortcut = isApplePlatform ? "\u2066⌘V\u2069" : "\u2066Ctrl+V\u2069";
  const screenshotShortcut = isApplePlatform ? "\u2066⌘+Shift+4\u2069" : "\u2066Win+Shift+S\u2069";

  // Header & View containers
  const enabledInput = document.getElementById("enabled");
  const lockNowBtn = document.getElementById("lock-now-btn");
  const lockedView = document.getElementById("locked-view");
  const mainView = document.getElementById("main-view");
  const footerPrivacyText = document.getElementById("footer-privacy-text");

  // Theme & Language controls
  const themeButtons = document.querySelectorAll("[data-theme-opt]");
  const langButtons = document.querySelectorAll("[data-lang-opt]");

  // Locked view elements
  const unlockPasskeyBtn = document.getElementById("unlock-passkey-btn");
  const unlockDivider = document.getElementById("unlock-divider");
  const unlockForm = document.getElementById("unlock-form");
  const unlockPasswordInput = document.getElementById("unlock-password");
  const unlockSubmitBtn = document.getElementById("unlock-submit-btn");
  const unlockStatus = document.getElementById("unlock-status");
  const resetVaultBtn = document.getElementById("reset-vault-btn");
  const resetConfirmBox = document.getElementById("reset-confirm-box");
  const resetConfirmYes = document.getElementById("reset-confirm-yes");
  const resetConfirmNo = document.getElementById("reset-confirm-no");

  // Main settings form elements
  const form = document.getElementById("settings-form");
  const idInput = document.getElementById("idNumber");
  const idBadge = document.getElementById("id-badge");
  const idHint = document.getElementById("id-hint");
  const mailInput = document.getElementById("mailAddress");
  const mailBadge = document.getElementById("mail-badge");
  const mailHint = document.getElementById("mail-hint");
  const prefixInput = document.getElementById("prefix");
  const secretInput = document.getElementById("secret");
  const secretHint = document.getElementById("secret-hint");
  const qrUploadBtn = document.getElementById("qr-upload-btn");
  const qrFileInput = document.getElementById("qr-file-input");
  const qrDropzone = document.getElementById("qr-dropzone");
  const qrPasteLabel = document.getElementById("qr-paste-label");
  const pasteQrBtn = document.getElementById("paste-qr-btn");
  const previewCode = document.getElementById("preview-code");
  const previewPrefix = document.getElementById("preview-prefix");
  const previewOtp = document.getElementById("preview-otp");
  const previewTimer = document.getElementById("preview-timer");
  const progressBar = document.getElementById("progress-bar");
  const copyOtpBtn = document.getElementById("copy-otp-btn");
  const copyBtn = document.getElementById("copy-btn");
  const autoSaveToggle = document.getElementById("autosave-toggle");
  const saveBtn = document.getElementById("save-btn");
  const clearBtn = document.getElementById("clear-btn");
  const statusMsg = document.getElementById("status-msg");

  // Security & Vault Lock elements
  const securityCard = document.getElementById("security-card");
  const securityBadge = document.getElementById("security-badge");
  const securitySetupPanel = document.getElementById("security-setup-panel");
  const securityManagePanel = document.getElementById("security-manage-panel");
  const enableVaultForm = document.getElementById("enable-vault-form");
  const newVaultPassword = document.getElementById("new-vault-password");
  const confirmVaultPassword = document.getElementById("confirm-vault-password");
  const setupAutoLock = document.getElementById("setup-autolock");
  const enableVaultBtn = document.getElementById("enable-vault-btn");
  const manageAutoLock = document.getElementById("manage-autolock");
  const passkeyStatusPill = document.getElementById("passkey-status-pill");
  const enrollPasskeyBtn = document.getElementById("enroll-passkey-btn");
  const removePasskeyBtn = document.getElementById("remove-passkey-btn");
  const passkeyHint = document.getElementById("passkey-hint");
  const toggleChangePwBtn = document.getElementById("toggle-change-pw-btn");
  const toggleDisableVaultBtn = document.getElementById("toggle-disable-vault-btn");
  const changePwForm = document.getElementById("change-pw-form");
  const currentVaultPassword = document.getElementById("current-vault-password");
  const nextVaultPassword = document.getElementById("next-vault-password");
  const nextVaultPasswordConfirm = document.getElementById("next-vault-password-confirm");
  const disableVaultForm = document.getElementById("disable-vault-form");
  const disableVaultPassword = document.getElementById("disable-vault-password");
  const securityStatus = document.getElementById("security-status");

  // Export & Import Backup elements
  const exportForm = document.getElementById("export-form");
  const exportPlainToggle = document.getElementById("export-plain-toggle");
  const exportPlainWarning = document.getElementById("export-plain-warning");
  const exportPasswordFields = document.getElementById("export-password-fields");
  const exportPassword = document.getElementById("export-password");
  const exportPasswordConfirm = document.getElementById("export-password-confirm");
  const exportSubmitBtn = document.getElementById("export-submit-btn");
  const importFileInput = document.getElementById("import-file-input");
  const importFileBtn = document.getElementById("import-file-btn");
  const importDecryptForm = document.getElementById("import-decrypt-form");
  const importFileLabel = document.getElementById("import-file-label");
  const importPassword = document.getElementById("import-password");
  const importDecryptBtn = document.getElementById("import-decrypt-btn");
  const importCancelBtn = document.getElementById("import-cancel-btn");
  const backupStatus = document.getElementById("backup-status");

  let appState = {
    enabled: true,
    autoSave: true,
    vaultEncrypted: false,
    locked: false,
    hasPasskey: false,
    autoLockMinutes: 60
  };
  let currentOtp = "";
  let prfUnsupportedReason = "";
  let copyOtpTimer = null;
  let copyFullTimer = null;
  let autoSaveTimer = null;
  let hasUnsavedChanges = false;
  let isSavingCredentials = false;
  let pendingAutoSaveAfterFinish = false;
  let pendingEncryptedBackup = null;
  let pendingBackupFileName = "";

  function updateThemeButtons() {
    const activeTheme = I18N.getTheme();
    themeButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-theme-opt") === activeTheme;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function updateLanguageButtons() {
    const activeLang = I18N.getLanguage();
    langButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-lang-opt") === activeLang;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });
  }

  function updateAutoSaveUI() {
    autoSaveToggle.checked = appState.autoSave;
    saveBtn.hidden = appState.autoSave;
  }

  function updateFooterText() {
    footerPrivacyText.textContent = appState.vaultEncrypted
      ? I18N.t("footerLocalEncrypted")
      : I18N.t("footerLocalPlain");
  }

  function updateSecurityDynamicLabels() {
    if (appState.vaultEncrypted) {
      securityBadge.className = "security-badge active";
      securityBadge.textContent = appState.hasPasskey
        ? I18N.t("securityBadgeAesPasskey")
        : I18N.t("securityBadgeAes");

      if (appState.hasPasskey) {
        passkeyStatusPill.textContent = I18N.t("passkeyEnabled");
        passkeyStatusPill.className = "badge-hint valid";
        enrollPasskeyBtn.textContent = I18N.t("passkeyReplaceBtn");
        removePasskeyBtn.hidden = false;
      } else {
        passkeyStatusPill.textContent = I18N.t("passkeyNotSet");
        passkeyStatusPill.className = "badge-hint";
        enrollPasskeyBtn.textContent = I18N.t("passkeySetUpBtn");
        removePasskeyBtn.hidden = true;
      }
    } else {
      securityBadge.className = "security-badge";
      securityBadge.textContent = I18N.t("securityBadgeOff");
    }

    passkeyHint.textContent = prfUnsupportedReason
      ? I18N.translateError(prfUnsupportedReason, "passkeyHintDefault")
      : I18N.t("passkeyHintDefault");
  }

  function updateToggleVisLabels() {
    document.querySelectorAll(".toggle-vis").forEach((btn) => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      const isShown = Boolean(input && input.type !== "password");
      btn.textContent = isShown ? I18N.t("hideBtn") : I18N.t("showBtn");
    });
  }

  function applyTranslations() {
    const vars = {
      shortcut: pasteShortcut,
      pasteShortcut,
      screenshotShortcut
    };
    document.title = I18N.t("pageTitleSettings");
    I18N.applyDomTranslations(document, vars);

    qrPasteLabel.textContent = I18N.t("qrPasteStrong", vars);
    qrDropzone.title = I18N.t("qrDropzoneTitle", vars);

    updateToggleVisLabels();
    updateSecurityDynamicLabels();
    updateExportModeUI();
    if (pendingBackupFileName) {
      importFileLabel.textContent = I18N.t("backupImportFileLabel", { file: pendingBackupFileName });
    }
    updateFooterText();
    updateIdValidation();
    updateMailValidation();
    lastPreviewKey = "";
    updateLivePreview();
  }

  // Clipboard helper with Safari/legacy fallback
  async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // Fall through
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (!ok) throw new Error("Copy failed");
  }

  function getCurrentTab() {
    if (!extAPI.tabs || typeof extAPI.tabs.getCurrent !== "function") {
      return Promise.resolve(null);
    }
    if (V.isBrowserNamespace) {
      return Promise.resolve(extAPI.tabs.getCurrent()).then(
        (tab) => tab || null,
        () => null
      );
    }
    return new Promise((resolve) => {
      try {
        extAPI.tabs.getCurrent((tab) => resolve(tab || null));
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function openPasskeyWindow(mode, source = "") {
    const query = `mode=${encodeURIComponent(mode)}${source ? `&source=${encodeURIComponent(source)}` : ""}`;
    const url = extAPI.runtime.getURL(`unlock.html?${query}`);
    if (extAPI.windows && typeof extAPI.windows.create === "function") {
      try {
        const res = extAPI.windows.create({
          url,
          type: "popup",
          width: 420,
          height: mode === "unlock" ? 440 : 340
        });
        if (res && typeof res.then === "function") await res;
        window.close();
        return;
      } catch (_) {
        // Fall back to tab
      }
    }
    if (extAPI.tabs && typeof extAPI.tabs.create === "function") {
      const res = extAPI.tabs.create({ url });
      if (res && typeof res.then === "function") await res;
      window.close();
    }
  }

  // Status message helpers
  let statusTimeout;
  function showStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.classList.toggle("error", isError);
    clearTimeout(statusTimeout);
    statusTimeout = setTimeout(() => {
      statusMsg.textContent = "";
    }, 3500);
  }

  let securityStatusTimeout;
  function showSecurityStatus(text, isError = false) {
    securityStatus.textContent = text;
    securityStatus.classList.toggle("error", isError);
    clearTimeout(securityStatusTimeout);
    if (!isError) {
      securityStatusTimeout = setTimeout(() => {
        securityStatus.textContent = "";
      }, 4500);
    }
  }

  function showUnlockStatus(text, isError = false) {
    unlockStatus.textContent = text;
    unlockStatus.classList.toggle("error", isError);
  }

  let backupStatusTimeout;
  function showBackupStatus(text, isError = false) {
    backupStatus.textContent = text;
    backupStatus.classList.toggle("error", isError);
    clearTimeout(backupStatusTimeout);
    if (!isError && text) {
      backupStatusTimeout = setTimeout(() => {
        backupStatus.textContent = "";
      }, 4500);
    }
  }

  function updateExportModeUI() {
    const isPlain = Boolean(exportPlainToggle.checked);
    exportPlainWarning.hidden = !isPlain;
    exportPasswordFields.hidden = isPlain;
    exportSubmitBtn.className = isPlain
      ? "danger-btn full-width-btn"
      : "primary-btn full-width-btn";
    exportSubmitBtn.textContent = isPlain
      ? I18N.t("backupExportPlainBtn")
      : I18N.t("backupExportEncryptedBtn");
  }

  function resetPendingImport() {
    pendingEncryptedBackup = null;
    pendingBackupFileName = "";
    importPassword.value = "";
    importDecryptForm.hidden = true;
  }

  function updateIdValidation() {
    const val = idInput.value.trim();
    if (!val) {
      idBadge.textContent = I18N.t("idBadgeDefault");
      idBadge.className = "badge-hint";
      idHint.textContent = I18N.t("idHintDefault");
      idHint.classList.remove("error");
      return;
    }
    if (/^\d{9}$/.test(val)) {
      idBadge.textContent = I18N.t("idBadgeValid");
      idBadge.className = "badge-hint valid";
      idHint.textContent = I18N.t("idHintDefault");
      idHint.classList.remove("error");
    } else {
      idBadge.textContent = I18N.t("idBadgePartial", { count: val.length });
      idBadge.className = "badge-hint warn";
      idHint.textContent = I18N.t("idHintError");
      idHint.classList.add("error");
    }
  }

  function updateMailValidation() {
    const val = mailInput.value.trim();
    if (!val) {
      mailBadge.textContent = I18N.t("mailBadgeDefault");
      mailBadge.className = "badge-hint";
      mailHint.textContent = I18N.t("mailHintDefault");
      mailHint.classList.remove("error");
      return;
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      mailBadge.textContent = I18N.t("mailBadgeValid");
      mailBadge.className = "badge-hint valid";
      mailHint.textContent = I18N.t("mailHintDefault");
      mailHint.classList.remove("error");
    } else {
      mailBadge.textContent = I18N.t("mailBadgeWarn");
      mailBadge.className = "badge-hint warn";
      mailHint.textContent = I18N.t("mailHintError");
      mailHint.classList.add("error");
    }
  }

  let lastPreviewKey = "";

  async function updateLivePreview() {
    if (appState.vaultEncrypted && appState.locked) {
      return;
    }

    const rawInput = secretInput.value.trim();
    const prefixVal = prefixInput.value || "";
    if (!rawInput) {
      if (lastPreviewKey !== `EMPTY:${I18N.getLanguage()}`) {
        lastPreviewKey = `EMPTY:${I18N.getLanguage()}`;
        previewPrefix.textContent = "";
        previewOtp.textContent = "------";
        previewTimer.textContent = I18N.t("timerEmpty");
        progressBar.style.transform = "scaleX(0)";
        progressBar.classList.remove("expiring");
        copyOtpBtn.disabled = true;
        copyBtn.disabled = true;
        currentOtp = "";
        secretHint.textContent = I18N.t("secretHintDefault");
        secretHint.classList.remove("error");
      }
      return;
    }

    if (/otpauth:\/\/|[?&]secret=/i.test(rawInput)) {
      const extracted = V.extractSecretFromPayload(rawInput);
      if (extracted && extracted !== rawInput) {
        secretInput.value = extracted;
      }
    }

    const rawSecret = secretInput.value.trim();
    try {
      const otp = await V.generateTOTP(rawSecret);
      const remaining = 30 - (Math.floor(Date.now() / 1000) % 30);
      const key = `${prefixVal}:${otp}:${remaining}:${I18N.getLanguage()}`;
      if (key === lastPreviewKey) return;
      lastPreviewKey = key;

      currentOtp = otp;
      const scale = Math.max(0, Math.min(1, remaining / 30));
      if (previewPrefix.textContent !== prefixVal) previewPrefix.textContent = prefixVal;
      if (previewOtp.textContent !== otp) previewOtp.textContent = otp;
      previewTimer.textContent = I18N.t("timerSeconds", { sec: remaining });
      progressBar.style.transform = `scaleX(${scale.toFixed(4)})`;
      progressBar.classList.toggle("expiring", remaining <= 5);
      copyOtpBtn.disabled = false;
      copyBtn.disabled = false;
      if (secretHint.classList.contains("error") || secretHint.textContent !== I18N.t("secretHintDefault")) {
        secretHint.textContent = I18N.t("secretHintDefault");
        secretHint.classList.remove("error");
      }
    } catch (err) {
      const errMsg = I18N.translateError(err && err.message, "statusInvalidBase32");
      const key = `ERR:${errMsg}:${I18N.getLanguage()}`;
      if (key === lastPreviewKey) return;
      lastPreviewKey = key;

      previewPrefix.textContent = "";
      previewOtp.textContent = I18N.t("previewErrorCode");
      previewTimer.textContent = I18N.t("timerEmpty");
      progressBar.style.transform = "scaleX(0)";
      progressBar.classList.remove("expiring");
      copyOtpBtn.disabled = true;
      copyBtn.disabled = true;
      currentOtp = "";
      secretHint.textContent = errMsg;
      secretHint.classList.add("error");
    }
  }

  function renderState(state, preserveInputs = false) {
    if (state.language === "en" || state.language === "he") {
      I18N.applyLanguage(state.language);
    }
    if (state.theme) {
      I18N.applyTheme(state.theme);
    }
    updateThemeButtons();
    updateLanguageButtons();

    appState = {
      enabled: state.enabled !== false,
      autoSave: state.autoSave !== false,
      vaultEncrypted: Boolean(state.vaultEncrypted),
      locked: Boolean(state.locked),
      hasPasskey: Boolean(state.hasPasskey),
      autoLockMinutes:
        typeof state.autoLockMinutes === "number" ? state.autoLockMinutes : 60
    };

    enabledInput.checked = appState.enabled;
    updateAutoSaveUI();

    if (appState.vaultEncrypted && appState.locked) {
      // Clear decrypted values from DOM while locked
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
      hasUnsavedChanges = false;
      idInput.value = "";
      mailInput.value = "";
      prefixInput.value = "";
      secretInput.value = "";
      currentOtp = "";
      lastPreviewKey = "";
      exportPassword.value = "";
      exportPasswordConfirm.value = "";
      resetPendingImport();

      lockNowBtn.hidden = true;
      mainView.hidden = true;
      lockedView.hidden = false;

      unlockPasskeyBtn.hidden = !appState.hasPasskey;
      unlockDivider.hidden = !appState.hasPasskey;
      resetConfirmBox.hidden = true;
      unlockPasswordInput.value = "";
      showUnlockStatus("");

      applyTranslations();

      if (appState.hasPasskey) {
        unlockPasskeyBtn.focus();
      } else {
        unlockPasswordInput.focus();
      }
      return;
    }

    lockedView.hidden = true;
    mainView.hidden = false;
    lockNowBtn.hidden = !appState.vaultEncrypted;

    if (!preserveInputs && state.credentials) {
      idInput.value = state.credentials.idNumber || "";
      mailInput.value = state.credentials.mailAddress || "";
      prefixInput.value = state.credentials.prefix || "";
      secretInput.value = state.credentials.secret || "";
      hasUnsavedChanges = false;
    }

    // Security card UI
    if (appState.vaultEncrypted) {
      securitySetupPanel.hidden = true;
      securityManagePanel.hidden = false;
      manageAutoLock.value = String(appState.autoLockMinutes);
    } else {
      securitySetupPanel.hidden = false;
      securityManagePanel.hidden = true;
      changePwForm.hidden = true;
      disableVaultForm.hidden = true;
    }

    applyTranslations();
  }

  async function refreshState(preserveInputs = false, retryCount = 1) {
    try {
      const res = await V.sendMessage({ type: "GET_STATE" });
      if (res && res.ok) {
        renderState(res, preserveInputs);
      }
    } catch (err) {
      if (retryCount > 0) {
        await new Promise((r) => setTimeout(r, 200));
        return refreshState(preserveInputs, retryCount - 1);
      }
      console.error("[Auto Prefix OTP] Failed to load state:", err);
      showStatus(I18N.t("statusFailedLoadState"), true);
    }
  }

  // Persist credentials (used by both Autosave and explicit Save Settings)
  async function persistCredentials({ silentOnInvalidSecret = false, isAuto = false, normalizeSecretField = false } = {}) {
    if (appState.vaultEncrypted && appState.locked) return false;
    if (isSavingCredentials) {
      if (isAuto) pendingAutoSaveAfterFinish = true;
      return false;
    }

    const enabled = enabledInput.checked;
    const idNumber = idInput.value.trim();
    const mailAddress = mailInput.value.trim();
    const prefix = prefixInput.value;
    const secret = V.extractSecretFromPayload(secretInput.value);

    if (secret) {
      try {
        V.base32ToBytes(secret);
      } catch (_) {
        if (!silentOnInvalidSecret) {
          showStatus(I18N.t("statusInvalidBase32"), true);
        }
        return false;
      }
    }

    isSavingCredentials = true;
    try {
      const res = await V.sendMessage({
        type: "SAVE_CREDENTIALS",
        enabled,
        idNumber,
        mailAddress,
        prefix,
        secret
      });
      if (!res || !res.ok) {
        showStatus(
          I18N.translateError(res && res.error, "statusFailedSaveSettings"),
          true
        );
        return false;
      }
      if (mailAddress && typeof res.mailAddress === "undefined") {
        showStatus(I18N.t("statusReloadBg"), true);
        return false;
      }
      hasUnsavedChanges = false;
      if (normalizeSecretField) {
        secretInput.value = secret;
      }
      updateIdValidation();
      updateMailValidation();
      lastPreviewKey = "";
      updateLivePreview();
      if (isAuto) {
        showStatus(
          appState.vaultEncrypted
            ? I18N.t("statusAutoSavedEncrypted")
            : I18N.t("statusAutoSaved")
        );
      } else {
        showStatus(
          appState.vaultEncrypted ? I18N.t("statusSavedEncrypted") : I18N.t("statusSaved")
        );
      }
      return true;
    } catch (err) {
      showStatus(I18N.translateError(err && err.message, "statusFailedSaveSettings"), true);
      return false;
    } finally {
      isSavingCredentials = false;
      if (pendingAutoSaveAfterFinish) {
        pendingAutoSaveAfterFinish = false;
        if (appState.autoSave && hasUnsavedChanges) {
          persistCredentials({ silentOnInvalidSecret: true, isAuto: true });
        }
      }
    }
  }

  function scheduleAutoSave() {
    if (appState.vaultEncrypted && appState.locked) return;
    hasUnsavedChanges = true;
    if (!appState.autoSave) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(() => {
      autoSaveTimer = null;
      persistCredentials({ silentOnInvalidSecret: true, isAuto: true });
    }, 400);
  }

  function flushAutoSave() {
    if (appState.vaultEncrypted && appState.locked) return;
    if (!appState.autoSave || !hasUnsavedChanges) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    persistCredentials({ silentOnInvalidSecret: true, isAuto: true });
  }

  // Theme & Language switcher handlers
  themeButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const theme = btn.getAttribute("data-theme-opt");
      I18N.applyTheme(theme);
      updateThemeButtons();
      try {
        await V.sendMessage({ type: "SET_PREFERENCES", theme: I18N.getTheme() });
      } catch (_) {
        showStatus(I18N.t("statusFailedSaveSetting"), true);
      }
    });
  });

  langButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const language = btn.getAttribute("data-lang-opt");
      I18N.applyLanguage(language);
      updateLanguageButtons();
      applyTranslations();
      try {
        await V.sendMessage({ type: "SET_PREFERENCES", language: I18N.getLanguage() });
      } catch (_) {
        showStatus(I18N.t("statusFailedSaveSetting"), true);
      }
    });
  });

  // Autosave toggle handler
  autoSaveToggle.addEventListener("change", async () => {
    const nextAutoSave = autoSaveToggle.checked;
    appState.autoSave = nextAutoSave;
    updateAutoSaveUI();

    if (!nextAutoSave) {
      clearTimeout(autoSaveTimer);
      autoSaveTimer = null;
    }

    try {
      const res = await V.sendMessage({ type: "SET_PREFERENCES", autoSave: nextAutoSave });
      if (!res || !res.ok) throw new Error((res && res.error) || "Failed");
      if (nextAutoSave && hasUnsavedChanges) {
        const saved = await persistCredentials({
          silentOnInvalidSecret: true,
          isAuto: true,
          normalizeSecretField: false
        });
        if (!saved) {
          showStatus(I18N.t("statusAutoSaveEnabled"));
        }
      } else {
        showStatus(
          nextAutoSave ? I18N.t("statusAutoSaveEnabled") : I18N.t("statusAutoSaveDisabled")
        );
      }
    } catch (_) {
      showStatus(I18N.t("statusFailedSaveSetting"), true);
    }
  });

  // Decode a QR code from an ImageBlob / File using BarcodeDetector or bundled jsQR
  async function decodeQrFromBlob(blob) {
    const bitmapUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not load image"));
        image.src = bitmapUrl;
      });

      if ("BarcodeDetector" in window) {
        try {
          const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          const results = await detector.detect(img);
          if (results && results.length > 0 && results[0].rawValue) {
            return results[0].rawValue;
          }
        } catch (_) {
          // Fall through to jsQR
        }
      }

      if (typeof window.jsQR === "function") {
        const attempts = [
          { scale: 1, pad: 0 },
          { scale: 1, pad: 24 },
          { scale: 2, pad: 32 },
          { scale: 600 / Math.max(img.width || 1, img.height || 1), pad: 24 }
        ];

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });

        for (const { scale, pad } of attempts) {
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          canvas.width = w + pad * 2;
          canvas.height = h + pad * 2;

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, pad, pad, w, h);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = window.jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth"
          });
          if (code && code.data) {
            return code.data;
          }
        }
      }

      throw new Error("No QR code found in image");
    } finally {
      URL.revokeObjectURL(bitmapUrl);
    }
  }

  async function applyExtractedSecret(extractedSecret, successKey) {
    V.base32ToBytes(extractedSecret);
    secretInput.value = extractedSecret;
    lastPreviewKey = "";
    await updateLivePreview();

    if (!appState.autoSave) {
      hasUnsavedChanges = true;
      showStatus(I18N.t("statusQrReadyToSave"));
      return;
    }

    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    const res = await V.sendMessage({
      type: "SAVE_CREDENTIALS",
      enabled: enabledInput.checked,
      idNumber: idInput.value.trim(),
      mailAddress: mailInput.value.trim(),
      prefix: prefixInput.value,
      secret: extractedSecret
    });
    if (!res || !res.ok) {
      throw new Error((res && res.error) || "Failed to save secret");
    }
    hasUnsavedChanges = false;
    showStatus(I18N.t(successKey));
  }

  async function handleQrImageBlob(blob) {
    if (appState.vaultEncrypted && appState.locked) return;
    try {
      showStatus(I18N.t("statusScanningQr"));
      const qrText = await decodeQrFromBlob(blob);
      const extractedSecret = V.extractSecretFromPayload(qrText);
      if (!extractedSecret) {
        showStatus(I18N.t("statusQrNoSecret"), true);
        return;
      }
      await applyExtractedSecret(extractedSecret, "statusQrLoaded");
    } catch (err) {
      showStatus(I18N.translateError(err && err.message, "statusQrReadFailed"), true);
    }
  }

  // Listen for Ctrl+V / ⌘V paste anywhere while unlocked
  document.addEventListener("paste", (e) => {
    if (appState.vaultEncrypted && appState.locked) return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;

    for (const item of items) {
      if (item.type && item.type.startsWith("image/")) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) handleQrImageBlob(blob);
        return;
      }
    }

    const pastedText = e.clipboardData.getData("text/plain");
    if (pastedText && /^otpauth:\/\//i.test(pastedText.trim())) {
      e.preventDefault();
      const extracted = V.extractSecretFromPayload(pastedText);
      applyExtractedSecret(extracted, "statusUriLoaded").catch((err) => {
        showStatus(I18N.translateError(err && err.message, "statusInvalidUriSecret"), true);
      });
    }
  });

  pasteQrBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!navigator.clipboard || !navigator.clipboard.read) {
      showStatus(I18N.t("statusPressShortcutPaste", { shortcut: pasteShortcut }), false);
      qrDropzone.focus();
      return;
    }
    try {
      const clipboardItems = await navigator.clipboard.read();
      for (const item of clipboardItems) {
        const imageType = item.types.find((t) => t.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          await handleQrImageBlob(blob);
          return;
        }
        if (item.types.includes("text/plain")) {
          const textBlob = await item.getType("text/plain");
          const text = await textBlob.text();
          if (/otpauth:\/\/|[?&]secret=/i.test(text)) {
            const extracted = V.extractSecretFromPayload(text);
            await applyExtractedSecret(extracted, "statusClipboardLoaded");
            return;
          }
        }
      }
      showStatus(I18N.t("statusNoClipboardQr"), true);
    } catch (_) {
      qrDropzone.focus();
      showStatus(I18N.t("statusPressShortcutPaste", { shortcut: pasteShortcut }), false);
    }
  });

  qrUploadBtn.addEventListener("click", () => qrFileInput.click());
  qrDropzone.addEventListener("click", (e) => {
    if (e.target === pasteQrBtn) return;
    qrDropzone.focus();
  });

  qrFileInput.addEventListener("change", () => {
    const file = qrFileInput.files && qrFileInput.files[0];
    if (file) {
      handleQrImageBlob(file);
      qrFileInput.value = "";
    }
  });

  qrDropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    qrDropzone.classList.add("dragover");
  });

  qrDropzone.addEventListener("dragleave", () => {
    qrDropzone.classList.remove("dragover");
  });

  qrDropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    qrDropzone.classList.remove("dragover");
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      handleQrImageBlob(file);
    } else {
      showStatus(I18N.t("statusDropImageFile"), true);
    }
  });

  // Touch-friendly help popover toggle (and prevent toggling <details> when inside <summary>)
  document.querySelectorAll(".help-trigger").forEach((trigger) => {
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const wasActive = trigger.classList.contains("active");
      document.querySelectorAll(".help-trigger.active").forEach((el) => el.classList.remove("active"));
      if (!wasActive) trigger.classList.add("active");
    });
  });

  document.addEventListener("click", () => {
    document.querySelectorAll(".help-trigger.active").forEach((el) => el.classList.remove("active"));
  });

  // Show/Hide password buttons
  document.querySelectorAll(".toggle-vis").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.getAttribute("data-target");
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? I18N.t("hideBtn") : I18N.t("showBtn");
    });
  });

  // Auto-fill enable toggle
  enabledInput.addEventListener("change", async () => {
    const enabled = enabledInput.checked;
    try {
      const res = await V.sendMessage({ type: "SET_ENABLED", enabled });
      if (!res || !res.ok) throw new Error((res && res.error) || "Failed");
      appState.enabled = enabled;
      if (!appState.locked) {
        showStatus(enabled ? I18N.t("statusAutoFillEnabled") : I18N.t("statusAutoFillPaused"));
      }
    } catch (_) {
      showStatus(I18N.t("statusFailedSaveSetting"), true);
    }
  });

  // Save credentials (manual submit / pressing Enter)
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    await persistCredentials({
      silentOnInvalidSecret: false,
      isAuto: appState.autoSave,
      normalizeSecretField: true
    });
  });

  // Clear credentials
  clearBtn.addEventListener("click", async () => {
    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;
    hasUnsavedChanges = false;
    try {
      const res = await V.sendMessage({ type: "CLEAR_CREDENTIALS" });
      if (!res || !res.ok) {
        showStatus(I18N.translateError(res && res.error, "statusFailedClear"), true);
        return;
      }
      idInput.value = "";
      mailInput.value = "";
      prefixInput.value = "";
      secretInput.value = "";
      updateIdValidation();
      updateMailValidation();
      lastPreviewKey = "";
      updateLivePreview();
      showStatus(I18N.t("statusCleared"));
    } catch (_) {
      showStatus(I18N.t("statusFailedClear"), true);
    }
  });

  // Copy buttons
  copyOtpBtn.addEventListener("click", async () => {
    if (!currentOtp) return;
    try {
      await copyTextToClipboard(currentOtp);
      copyOtpBtn.textContent = I18N.t("copiedBtn");
      clearTimeout(copyOtpTimer);
      copyOtpTimer = setTimeout(() => {
        copyOtpBtn.textContent = I18N.t("copyOtpBtn");
      }, 1500);
    } catch (_) {
      showStatus(I18N.t("statusFailedCopy"), true);
    }
  });

  copyBtn.addEventListener("click", async () => {
    if (!currentOtp) return;
    const fullValue = (prefixInput.value || "") + currentOtp;
    try {
      await copyTextToClipboard(fullValue);
      copyBtn.textContent = I18N.t("copiedBtn");
      clearTimeout(copyFullTimer);
      copyFullTimer = setTimeout(() => {
        copyBtn.textContent = I18N.t("copyFullBtn");
      }, 1500);
    } catch (_) {
      showStatus(I18N.t("statusFailedCopy"), true);
    }
  });

  // --- Vault Lock & WebAuthn PRF Controls ---

  lockNowBtn.addEventListener("click", async () => {
    flushAutoSave();
    await V.sendMessage({ type: "LOCK_VAULT" });
    await refreshState(false);
  });

  // Unlock with Master Password
  unlockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = unlockPasswordInput.value;
    if (!password) {
      showUnlockStatus(I18N.t("statusEnterMasterPw"), true);
      return;
    }
    unlockSubmitBtn.disabled = true;
    showUnlockStatus(I18N.t("statusDerivingKey"));
    try {
      const res = await V.sendMessage({
        type: "UNLOCK_WITH_PASSWORD",
        password,
        source: "options"
      });
      if (!res || !res.ok) {
        showUnlockStatus(
          I18N.translateError(res && res.error, "statusIncorrectMasterPw"),
          true
        );
        unlockPasswordInput.select();
        return;
      }
      unlockPasswordInput.value = "";
      await refreshState(false);
    } catch (err) {
      showUnlockStatus(I18N.translateError(err && err.message, "statusUnlockFailed"), true);
    } finally {
      unlockSubmitBtn.disabled = false;
    }
  });

  // Unlock with Windows Hello / Passkey (WebAuthn PRF)
  unlockPasskeyBtn.addEventListener("click", async () => {
    const currentTab = await getCurrentTab();
    if (!currentTab) {
      // Running inside toolbar popup: open standalone window so OS biometric dialog doesn't abort WebAuthn
      await openPasskeyWindow("unlock", "options");
      return;
    }

    // Running inside a full browser tab: invoke WebAuthn PRF inline
    unlockPasskeyBtn.disabled = true;
    showUnlockStatus(I18N.t("statusWaitingPasskey"));
    try {
      const ctx = await V.sendMessage({ type: "GET_UNLOCK_CONTEXT" });
      if (!ctx || !ctx.ok || !ctx.passkeySlot) {
        throw new Error(I18N.t("statusNoPasskeyEnrolled"));
      }
      const dek = await V.unlockWithPasskeyPrf(ctx.passkeySlot);
      const dekB64 = await V.exportDEKBase64(dek);
      const res = await V.sendMessage({
        type: "UNLOCK_WITH_DEK",
        dekB64,
        source: "options"
      });
      if (!res || !res.ok) {
        throw new Error((res && res.error) || I18N.t("statusFailedUnlockVault"));
      }
      await refreshState(false);
    } catch (err) {
      showUnlockStatus(
        I18N.translateError(err && err.message, "statusPasskeyUnlockFailed"),
        true
      );
    } finally {
      unlockPasskeyBtn.disabled = false;
    }
  });

  // Reset forgotten vault (inline two-step confirmation so toolbar popup never closes)
  resetVaultBtn.addEventListener("click", () => {
    resetConfirmBox.hidden = !resetConfirmBox.hidden;
  });

  resetConfirmNo.addEventListener("click", () => {
    resetConfirmBox.hidden = true;
  });

  resetConfirmYes.addEventListener("click", async () => {
    await V.sendMessage({ type: "RESET_VAULT" });
    resetConfirmBox.hidden = true;
    await refreshState(false);
    showStatus(I18N.t("statusVaultReset"));
  });

  // Enable Vault Lock (encrypt current credentials with Master Password)
  enableVaultForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = newVaultPassword.value;
    const confirm = confirmVaultPassword.value;

    if (password.length < 6) {
      showSecurityStatus(I18N.t("statusPwMinLength"), true);
      return;
    }
    if (password !== confirm) {
      showSecurityStatus(I18N.t("statusPwMismatch"), true);
      return;
    }

    const secret = V.extractSecretFromPayload(secretInput.value);
    if (secret) {
      try {
        V.base32ToBytes(secret);
      } catch (_) {
        showSecurityStatus(I18N.t("statusFixSecretBeforeEncrypt"), true);
        return;
      }
    }

    enableVaultBtn.disabled = true;
    showSecurityStatus(I18N.t("statusEncryptingVault"));
    try {
      const parsedAutoLock = parseInt(setupAutoLock.value, 10);
      const res = await V.sendMessage({
        type: "ENABLE_VAULT",
        password,
        autoLockMinutes: Number.isNaN(parsedAutoLock) ? 60 : parsedAutoLock,
        credentials: {
          idNumber: idInput.value.trim(),
          mailAddress: mailInput.value.trim(),
          prefix: prefixInput.value,
          secret
        }
      });
      if (!res || !res.ok) {
        showSecurityStatus(
          I18N.translateError(res && res.error, "statusFailedEnableVault"),
          true
        );
        return;
      }
      hasUnsavedChanges = false;
      newVaultPassword.value = "";
      confirmVaultPassword.value = "";
      await refreshState(true);
      securityCard.open = true;
      showSecurityStatus(I18N.t("statusVaultEnabledSuccess"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusFailedEnableVault"),
        true
      );
    } finally {
      enableVaultBtn.disabled = false;
    }
  });

  // Auto-lock selector change
  manageAutoLock.addEventListener("change", async () => {
    const parsed = parseInt(manageAutoLock.value, 10);
    const mins = Number.isNaN(parsed) ? 60 : parsed;
    try {
      const res = await V.sendMessage({ type: "SET_AUTO_LOCK", autoLockMinutes: mins });
      if (!res || !res.ok) throw new Error((res && res.error) || "Failed");
      appState.autoLockMinutes = mins;
      showSecurityStatus(I18N.t("statusAutoLockUpdated"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusFailedAutoLock"),
        true
      );
    }
  });

  // Enroll Windows Hello / Passkey (WebAuthn PRF)
  enrollPasskeyBtn.addEventListener("click", async () => {
    const currentTab = await getCurrentTab();
    if (!currentTab) {
      await V.sendMessage({ type: "BEGIN_PASSKEY_ENROLL" }).catch(() => {});
      await openPasskeyWindow("enroll");
      return;
    }

    enrollPasskeyBtn.disabled = true;
    showSecurityStatus(I18N.t("statusWaitingPasskey"));
    try {
      const ctx = await V.sendMessage({ type: "GET_UNLOCK_CONTEXT" });
      if (!ctx || !ctx.ok || ctx.locked || !ctx.dekB64) {
        throw new Error(I18N.t("statusVaultMustBeUnlocked"));
      }
      const dek = await V.importDEKBase64(ctx.dekB64);
      const passkeySlot = await V.enrollPasskeyPrf(dek);
      const res = await V.sendMessage({ type: "SAVE_PASSKEY_SLOT", passkeySlot });
      if (!res || !res.ok) {
        throw new Error((res && res.error) || I18N.t("statusFailedSavePasskey"));
      }
      await refreshState(true);
      showSecurityStatus(I18N.t("statusPasskeyEnabledSuccess"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusCouldNotEnablePasskey"),
        true
      );
    } finally {
      enrollPasskeyBtn.disabled = false;
    }
  });

  // Remove passkey
  removePasskeyBtn.addEventListener("click", async () => {
    try {
      const res = await V.sendMessage({ type: "REMOVE_PASSKEY_SLOT" });
      if (!res || !res.ok) throw new Error((res && res.error) || "Failed");
      await refreshState(true);
      showSecurityStatus(I18N.t("statusPasskeyRemoved"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusFailedRemovePasskey"),
        true
      );
    }
  });

  // Toggle Change Password / Disable Vault sub-panels
  toggleChangePwBtn.addEventListener("click", () => {
    disableVaultForm.hidden = true;
    changePwForm.hidden = !changePwForm.hidden;
    if (!changePwForm.hidden) currentVaultPassword.focus();
  });

  toggleDisableVaultBtn.addEventListener("click", () => {
    changePwForm.hidden = true;
    disableVaultForm.hidden = !disableVaultForm.hidden;
    if (!disableVaultForm.hidden) disableVaultPassword.focus();
  });

  // Change Master Password
  changePwForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const currentPassword = currentVaultPassword.value;
    const newPassword = nextVaultPassword.value;
    const confirmPassword = nextVaultPasswordConfirm.value;

    if (!currentPassword) {
      showSecurityStatus(I18N.t("statusEnterCurrentPw"), true);
      return;
    }
    if (newPassword.length < 6) {
      showSecurityStatus(I18N.t("statusNewPwMinLength"), true);
      return;
    }
    if (newPassword !== confirmPassword) {
      showSecurityStatus(I18N.t("statusNewPwMismatch"), true);
      return;
    }

    showSecurityStatus(I18N.t("statusUpdatingMasterPw"));
    try {
      const res = await V.sendMessage({
        type: "CHANGE_PASSWORD",
        currentPassword,
        newPassword
      });
      if (!res || !res.ok) {
        showSecurityStatus(
          I18N.translateError(res && res.error, "statusFailedChangePw"),
          true
        );
        return;
      }
      currentVaultPassword.value = "";
      nextVaultPassword.value = "";
      nextVaultPasswordConfirm.value = "";
      changePwForm.hidden = true;
      showSecurityStatus(I18N.t("statusMasterPwUpdated"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusFailedChangePw"),
        true
      );
    }
  });

  // Disable Vault Lock
  disableVaultForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = disableVaultPassword.value;
    if (!password) {
      showSecurityStatus(I18N.t("statusEnterPwToConfirm"), true);
      return;
    }

    showSecurityStatus(I18N.t("statusDecryptingVault"));
    try {
      const res = await V.sendMessage({ type: "DISABLE_VAULT", password });
      if (!res || !res.ok) {
        showSecurityStatus(
          I18N.translateError(res && res.error, "statusIncorrectMasterPw"),
          true
        );
        return;
      }
      disableVaultPassword.value = "";
      disableVaultForm.hidden = true;
      await refreshState(false);
      showSecurityStatus(I18N.t("statusVaultDisabled"));
    } catch (err) {
      showSecurityStatus(
        I18N.translateError(err && err.message, "statusFailedDisableVault"),
        true
      );
    }
  });

  // --- Export & Import Settings Backup ---

  function downloadJsonFile(dataObj, filename) {
    const json = JSON.stringify(dataObj, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildCurrentBackupPayload() {
    const rawSecret = V.extractSecretFromPayload(secretInput.value);
    if (rawSecret) {
      V.base32ToBytes(rawSecret);
    }
    return {
      credentials: {
        idNumber: idInput.value.trim(),
        mailAddress: mailInput.value.trim(),
        prefix: prefixInput.value,
        secret: rawSecret
      },
      preferences: {
        enabled: enabledInput.checked,
        autoSave: appState.autoSave,
        language: I18N.getLanguage(),
        theme: I18N.getTheme()
      }
    };
  }

  async function applyImportedBackupPayload(payload) {
    if (!payload || typeof payload !== "object" || !payload.credentials || typeof payload.credentials !== "object") {
      throw new Error("Invalid backup file format.");
    }

    const creds = payload.credentials;
    const prefs = payload.preferences && typeof payload.preferences === "object" ? payload.preferences : {};

    const idNumber = typeof creds.idNumber === "string" ? creds.idNumber.trim() : "";
    const mailAddress = typeof creds.mailAddress === "string" ? creds.mailAddress.trim() : "";
    const prefix = typeof creds.prefix === "string" ? creds.prefix : "";
    const secret = typeof creds.secret === "string" ? V.extractSecretFromPayload(creds.secret) : "";

    if (secret) {
      V.base32ToBytes(secret);
    }

    const enabled = typeof prefs.enabled === "boolean" ? prefs.enabled : enabledInput.checked;

    clearTimeout(autoSaveTimer);
    autoSaveTimer = null;

    const saveRes = await V.sendMessage({
      type: "SAVE_CREDENTIALS",
      enabled,
      idNumber,
      mailAddress,
      prefix,
      secret
    });
    if (!saveRes || !saveRes.ok) {
      throw new Error((saveRes && saveRes.error) || I18N.t("statusBackupImportFailed"));
    }

    const prefMsg = { type: "SET_PREFERENCES" };
    let hasPrefUpdates = false;
    if (prefs.language === "en" || prefs.language === "he") {
      prefMsg.language = prefs.language;
      hasPrefUpdates = true;
    }
    if (prefs.theme === "system" || prefs.theme === "light" || prefs.theme === "dark") {
      prefMsg.theme = prefs.theme;
      hasPrefUpdates = true;
    }
    if (typeof prefs.autoSave === "boolean") {
      prefMsg.autoSave = prefs.autoSave;
      hasPrefUpdates = true;
    }
    if (hasPrefUpdates) {
      await V.sendMessage(prefMsg);
    }

    hasUnsavedChanges = false;
    resetPendingImport();
    await refreshState(false);
    showBackupStatus(I18N.t("statusBackupImported"));
  }

  exportPlainToggle.addEventListener("change", () => {
    updateExportModeUI();
    showBackupStatus("");
  });

  exportForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (appState.vaultEncrypted && appState.locked) return;

    const isPlain = Boolean(exportPlainToggle.checked);
    const dateStamp = new Date().toISOString().slice(0, 10);

    let payload;
    try {
      payload = buildCurrentBackupPayload();
    } catch (err) {
      showBackupStatus(I18N.translateError(err && err.message, "statusInvalidBase32"), true);
      return;
    }

    if (isPlain) {
      const plainBackup = {
        app: "auto-prefix-otp",
        formatVersion: 1,
        encrypted: false,
        exportedAt: new Date().toISOString(),
        credentials: payload.credentials,
        preferences: payload.preferences
      };
      try {
        downloadJsonFile(plainBackup, `auto-prefix-otp-backup-UNENCRYPTED-${dateStamp}.json`);
        showBackupStatus(I18N.t("statusBackupExportedPlain"));
      } catch (err) {
        showBackupStatus(
          I18N.translateError(err && err.message, "statusBackupExportFailed"),
          true
        );
      }
      return;
    }

    const password = exportPassword.value;
    const confirm = exportPasswordConfirm.value;
    if (password.length < 6) {
      showBackupStatus(I18N.t("statusBackupPwMin"), true);
      exportPassword.focus();
      return;
    }
    if (password !== confirm) {
      showBackupStatus(I18N.t("statusBackupPwMismatch"), true);
      exportPasswordConfirm.focus();
      return;
    }

    exportSubmitBtn.disabled = true;
    showBackupStatus(I18N.t("statusBackupEncrypting"));
    try {
      const encryptedBackup = await V.encryptBackupPayload(payload, password);
      downloadJsonFile(encryptedBackup, `auto-prefix-otp-backup-${dateStamp}.json`);
      exportPassword.value = "";
      exportPasswordConfirm.value = "";
      showBackupStatus(I18N.t("statusBackupExportedEncrypted"));
    } catch (err) {
      showBackupStatus(
        I18N.translateError(err && err.message, "statusBackupExportFailed"),
        true
      );
    } finally {
      exportSubmitBtn.disabled = false;
    }
  });

  importFileBtn.addEventListener("click", () => {
    importFileInput.click();
  });

  importFileInput.addEventListener("change", async () => {
    const file = importFileInput.files && importFileInput.files[0];
    importFileInput.value = "";
    if (!file) return;

    resetPendingImport();
    showBackupStatus(I18N.t("statusBackupReading"));
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (_) {
        throw new Error("Invalid backup file format.");
      }

      if (!parsed || typeof parsed !== "object" || parsed.app !== "auto-prefix-otp") {
        throw new Error("Invalid backup file format.");
      }

      if (parsed.encrypted === true) {
        if (!parsed.salt || !parsed.iv || !parsed.ciphertext) {
          throw new Error("Invalid backup file format.");
        }
        pendingEncryptedBackup = parsed;
        pendingBackupFileName = file.name || "backup.json";
        importFileLabel.textContent = I18N.t("backupImportFileLabel", {
          file: pendingBackupFileName
        });
        importDecryptForm.hidden = false;
        showBackupStatus("");
        importPassword.focus();
        return;
      }

      if (parsed.encrypted === false) {
        await applyImportedBackupPayload(parsed);
        return;
      }

      throw new Error("Invalid backup file format.");
    } catch (err) {
      showBackupStatus(
        I18N.translateError(err && err.message, "statusBackupImportFailed"),
        true
      );
    }
  });

  importCancelBtn.addEventListener("click", () => {
    resetPendingImport();
    showBackupStatus("");
  });

  importDecryptForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!pendingEncryptedBackup) return;
    const password = importPassword.value;
    if (!password) {
      showBackupStatus(I18N.t("statusBackupEnterPw"), true);
      importPassword.focus();
      return;
    }

    importDecryptBtn.disabled = true;
    showBackupStatus(I18N.t("statusBackupDecrypting"));
    try {
      const payload = await V.decryptBackupPayload(pendingEncryptedBackup, password);
      await applyImportedBackupPayload(payload);
    } catch (err) {
      showBackupStatus(
        I18N.translateError(err && err.message, "statusBackupImportFailed"),
        true
      );
      importPassword.select();
    } finally {
      importDecryptBtn.disabled = false;
    }
  });

  // Detect WebAuthn PRF support hint asynchronously
  V.checkPrfSupport().then((cap) => {
    if (cap.supported === false && cap.reason) {
      prfUnsupportedReason = cap.reason;
      passkeyHint.textContent = I18N.translateError(cap.reason, "passkeyHintDefault");
    }
  });

  // Keep options tab in sync when unlocked/enrolled via standalone unlock.html or changed in another tab
  if (extAPI.runtime && extAPI.runtime.onMessage) {
    extAPI.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === "VAULT_STATE_CHANGED") {
        refreshState(!appState.locked);
      }
    });
  }

  // Credential field listeners (validation + live preview + autosave)
  idInput.addEventListener("input", () => {
    updateIdValidation();
    scheduleAutoSave();
  });
  mailInput.addEventListener("input", () => {
    updateMailValidation();
    scheduleAutoSave();
  });
  prefixInput.addEventListener("input", () => {
    lastPreviewKey = "";
    updateLivePreview();
    scheduleAutoSave();
  });
  secretInput.addEventListener("input", () => {
    lastPreviewKey = "";
    updateLivePreview();
    scheduleAutoSave();
  });

  [idInput, mailInput, prefixInput, secretInput].forEach((input) => {
    input.addEventListener("blur", flushAutoSave);
  });

  window.addEventListener("pagehide", flushAutoSave);

  // Initial UI hydration with cached theme/language before state loads
  updateThemeButtons();
  updateLanguageButtons();
  updateAutoSaveUI();
  applyTranslations();

  refreshState(false);
  setInterval(updateLivePreview, 1000);
})();
