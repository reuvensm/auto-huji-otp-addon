(function () {
  "use strict";

  const V = globalThis.VaultCrypto;
  const I18N = globalThis.AppI18n;
  const extAPI = V.extAPI;
  const params = new URLSearchParams(window.location.search);
  const mode = params.get("mode") === "enroll" ? "enroll" : "unlock";
  const source = params.get("source") === "options" ? "options" : "";

  if (mode === "enroll") {
    try {
      if (extAPI.runtime && typeof extAPI.runtime.connect === "function") {
        extAPI.runtime.connect({ name: "enroll-view" });
      }
    } catch (_) {
      // Ignore
    }
  }

  const pageTitle = document.getElementById("page-title");
  const pageSubtitle = document.getElementById("page-subtitle");
  const heroIcon = document.getElementById("hero-icon");
  const pageDesc = document.getElementById("page-desc");
  const actionBtn = document.getElementById("action-btn");
  const statusMsg = document.getElementById("status-msg");
  const showFallbackBtn = document.getElementById("show-fallback-btn");
  const fallbackBox = document.getElementById("fallback-box");
  const fallbackDivider = document.getElementById("fallback-divider");
  const fallbackForm = document.getElementById("fallback-form");
  const fallbackPassword = document.getElementById("fallback-password");

  let context = null;
  let isBusy = false;

  function applyStaticTranslations() {
    document.title = I18N.t("pageTitleUnlock");
    I18N.applyDomTranslations(document);
    document.querySelectorAll(".toggle-vis").forEach((btn) => {
      const target = document.getElementById(btn.getAttribute("data-target"));
      const isShown = Boolean(target && target.type !== "password");
      btn.textContent = isShown ? I18N.t("hideBtn") : I18N.t("showBtn");
    });
  }

  function setStatus(text, isError = false) {
    statusMsg.textContent = text;
    statusMsg.classList.toggle("error", isError);
  }

  function revealPasswordFallback(focusInput = true) {
    fallbackBox.hidden = false;
    if (showFallbackBtn) showFallbackBtn.hidden = true;
    if (focusInput) {
      fallbackPassword.focus();
    }
  }

  document.querySelectorAll(".toggle-vis").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.getAttribute("data-target"));
      if (!target) return;
      const isPassword = target.type === "password";
      target.type = isPassword ? "text" : "password";
      btn.textContent = isPassword ? I18N.t("hideBtn") : I18N.t("showBtn");
    });
  });

  if (showFallbackBtn) {
    showFallbackBtn.addEventListener("click", () => {
      revealPasswordFallback(true);
    });
  }

  async function runAction(isAutoTrigger = false) {
    if (!context || isBusy) return;
    isBusy = true;
    actionBtn.disabled = true;
    setStatus(I18N.t("statusWaitingPasskey"));

    try {
      if (mode === "enroll") {
        const dek = await V.importDEKBase64(context.dekB64);
        const passkeySlot = await V.enrollPasskeyPrf(dek);
        const res = await V.sendMessage({ type: "SAVE_PASSKEY_SLOT", passkeySlot });
        if (!res || !res.ok) {
          throw new Error((res && res.error) || I18N.t("statusFailedSavePasskey"));
        }
        heroIcon.textContent = "✅";
        setStatus(I18N.t("unlockEnrollSuccessClosing"));
        setTimeout(() => window.close(), 700);
      } else {
        const dek = await V.unlockWithPasskeyPrf(context.passkeySlot);
        const dekB64 = await V.exportDEKBase64(dek);
        const unlockMsg = { type: "UNLOCK_WITH_DEK", dekB64 };
        if (source) unlockMsg.source = source;
        const res = await V.sendMessage(unlockMsg);
        if (!res || !res.ok) {
          throw new Error((res && res.error) || I18N.t("statusFailedUnlockVault"));
        }
        heroIcon.textContent = "🔓";
        setStatus(I18N.t("unlockSuccessClosing"));
        setTimeout(() => window.close(), 450);
      }
    } catch (err) {
      const rawMsg = err && err.message ? err.message : "";
      const translated = I18N.translateError(rawMsg, "unlockAuthFailed");
      setStatus(translated, !isAutoTrigger || !/cancel/i.test(rawMsg));
      actionBtn.disabled = false;
      if (mode === "unlock") {
        actionBtn.textContent = I18N.t("unlockRetryPasskeyBtn");
        revealPasswordFallback(true);
      }
    } finally {
      isBusy = false;
    }
  }

  async function init() {
    applyStaticTranslations();

    try {
      context = await V.sendMessage({ type: "GET_UNLOCK_CONTEXT" });
    } catch (_) {
      setStatus(I18N.t("unlockBgUnreachable"), true);
      actionBtn.disabled = true;
      return;
    }

    if (context) {
      if (context.language === "en" || context.language === "he") {
        I18N.applyLanguage(context.language);
      }
      if (context.theme) {
        I18N.applyTheme(context.theme);
      }
      applyStaticTranslations();
    }

    if (!context || !context.ok || !context.vaultEncrypted) {
      setStatus(I18N.t("unlockVaultNotEnabled"), true);
      actionBtn.disabled = true;
      return;
    }

    if (mode === "enroll") {
      pageTitle.textContent = I18N.t("enrollHeader");
      pageSubtitle.textContent = I18N.t("enrollSubtitle");
      heroIcon.textContent = "🪪";
      pageDesc.textContent = I18N.t("enrollDesc");
      actionBtn.textContent = I18N.t("enrollActionBtn");

      if (context.locked || !context.dekB64) {
        setStatus(I18N.t("enrollLockedError"), true);
        actionBtn.disabled = true;
        return;
      }

      actionBtn.focus();
      return;
    }

    // Unlock mode
    pageTitle.textContent = I18N.t("unlockTitleMode");
    pageSubtitle.textContent = I18N.t("unlockSubtitleMode");
    heroIcon.textContent = "🔐";

    if (!context.locked) {
      setStatus(I18N.t("unlockAlreadyUnlocked"));
      actionBtn.disabled = true;
      setTimeout(() => window.close(), 500);
      return;
    }

    if (!context.passkeySlot) {
      actionBtn.hidden = true;
      if (fallbackDivider) fallbackDivider.hidden = true;
      pageDesc.textContent = I18N.t("unlockPasswordOnlyDesc");
      revealPasswordFallback(true);
      return;
    }

    // Passkey is configured: auto-trigger Windows Hello / Passkey immediately, with Master Password fallback on fail/cancel
    pageDesc.textContent = I18N.t("unlockAutoPasskeyDesc");
    actionBtn.textContent = I18N.t("unlockWithPasskey");
    fallbackBox.hidden = true;
    if (showFallbackBtn) showFallbackBtn.hidden = false;

    setTimeout(() => {
      runAction(true);
    }, 120);
  }

  actionBtn.addEventListener("click", () => {
    runAction(false);
  });

  fallbackForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const password = fallbackPassword.value;
    if (!password) {
      setStatus(I18N.t("statusEnterMasterPw"), true);
      return;
    }
    setStatus(I18N.t("unlockUnlocking"));
    try {
      const unlockMsg = { type: "UNLOCK_WITH_PASSWORD", password };
      if (source) unlockMsg.source = source;
      const res = await V.sendMessage(unlockMsg);
      if (!res || !res.ok) {
        setStatus(
          I18N.translateError(res && res.error, "statusIncorrectMasterPw"),
          true
        );
        fallbackPassword.select();
        return;
      }
      heroIcon.textContent = "🔓";
      setStatus(I18N.t("unlockSuccessClosing"));
      setTimeout(() => window.close(), 450);
    } catch (err) {
      setStatus(I18N.translateError(err && err.message, "statusUnlockFailed"), true);
    }
  });

  init();
})();
