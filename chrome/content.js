const isBrowserNamespace = typeof browser !== "undefined";
const extAPI = isBrowserNamespace ? browser : chrome;

const UNLOCK_HOST_ID = "auto-prefix-otp-unlock-host";
let unlockBannerDismissed = false;
let isFilling = false;
let lastFilledWindow = null;

// Helper to set input value and notify page validation scripts
function setInputValue(element, value) {
  if (!element) return;
  element.value = value;
  element.dataset.autoFilled = "true";
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
}

function sendBgMessage(payload) {
  if (isBrowserNamespace) {
    return Promise.resolve(extAPI.runtime.sendMessage(payload)).catch(() => null);
  }
  return new Promise((resolve) => {
    try {
      extAPI.runtime.sendMessage(payload, (response) => {
        const err = extAPI.runtime && extAPI.runtime.lastError;
        if (err) resolve(null);
        else resolve(response || null);
      });
    } catch (_) {
      resolve(null);
    }
  });
}

function removeUnlockBanner() {
  const existing = document.getElementById(UNLOCK_HOST_ID);
  if (existing) existing.remove();
}

function resolveBannerLang(lang) {
  if (lang === "he" || lang === "en") return lang;
  return "he";
}

function getBannerStrings(lang) {
  if (lang === "he") {
    return {
      dir: "rtl",
      align: "right",
      title: "🔒 Auto Prefix OTP נעול",
      dismiss: "סגירה",
      dismissAria: "סגירת הודעת הנעילה",
      desc: "פתחו את הכספת כדי למלא אוטומטית את פרטי ההתחברות וה-OTP.",
      unlockPasskey: "🪪 פתיחה עם מפתח גישה / סיסמה",
      unlockPassword: "🔓 פתיחה עם סיסמה ראשית"
    };
  }
  return {
    dir: "ltr",
    align: "left",
    title: "🔒 Auto Prefix OTP Locked",
    dismiss: "Dismiss",
    dismissAria: "Dismiss unlock prompt",
    desc: "Unlock your vault to automatically fill your HUJI login & OTP.",
    unlockPasskey: "🪪 Unlock with Passkey / Password",
    unlockPassword: "🔓 Unlock with Master Password"
  };
}

let lastBannerSignature = "";

function showUnlockBanner(hasPasskey, rawLanguage, rawTheme) {
  if (unlockBannerDismissed || !document.body) return;

  const lang = resolveBannerLang(rawLanguage);
  const theme = rawTheme === "dark" || rawTheme === "light" ? rawTheme : "system";
  const sig = `${Boolean(hasPasskey)}:${lang}:${theme}`;
  const existing = document.getElementById(UNLOCK_HOST_ID);
  if (existing) {
    if (lastBannerSignature === sig) return;
    existing.remove();
  }
  lastBannerSignature = sig;

  const str = getBannerStrings(lang);

  const host = document.createElement("div");
  host.id = UNLOCK_HOST_ID;
  host.style.all = "initial";
  host.style.position = "fixed";
  host.style.top = "16px";
  host.style.right = "16px";
  host.style.zIndex = "2147483647";

  // Closed Shadow DOM isolates our UI from HUJI page styles and scripts
  const shadow = host.attachShadow({ mode: "closed" });

  const style = document.createElement("style");
  style.textContent = `
    :host {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    }
    .card {
      width: 280px;
      background: #ffffff;
      color: #0f172a;
      border: 1px solid #cbd5e1;
      border-radius: 12px;
      padding: 12px 14px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.22);
      display: flex;
      flex-direction: column;
      gap: 9px;
      direction: ${str.dir};
      text-align: ${str.align};
      box-sizing: border-box;
    }
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .title {
      font-size: 13px;
      font-weight: 700;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .close-btn {
      background: transparent;
      border: none;
      color: #64748b;
      font-size: 16px;
      line-height: 1;
      cursor: pointer;
      padding: 2px 5px;
      border-radius: 5px;
    }
    .close-btn:hover {
      background: #f1f5f9;
      color: #0f172a;
    }
    .desc {
      font-size: 11.5px;
      color: #475569;
      line-height: 1.4;
      margin: 0;
    }
    .unlock-btn {
      width: 100%;
      background: #2563eb;
      color: #ffffff;
      border: none;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: background-color 0.15s;
    }
    .unlock-btn.passkey {
      background: #0f766e;
    }
    .unlock-btn:hover {
      background: #1d4ed8;
    }
    .unlock-btn.passkey:hover {
      background: #115e59;
    }
    .card.theme-dark {
      background: #1e293b;
      color: #f8fafc;
      border-color: #334155;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
    }
    .card.theme-dark .desc {
      color: #94a3b8;
    }
    .card.theme-dark .close-btn {
      color: #94a3b8;
    }
    .card.theme-dark .close-btn:hover {
      background: #334155;
      color: #f8fafc;
    }
    @media (prefers-color-scheme: dark) {
      .card.theme-system {
        background: #1e293b;
        color: #f8fafc;
        border-color: #334155;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
      }
      .card.theme-system .desc {
        color: #94a3b8;
      }
      .card.theme-system .close-btn {
        color: #94a3b8;
      }
      .card.theme-system .close-btn:hover {
        background: #334155;
        color: #f8fafc;
      }
    }
  `;

  const card = document.createElement("div");
  card.className = `card theme-${theme}`;

  const top = document.createElement("div");
  top.className = "top";

  const title = document.createElement("div");
  title.className = "title";
  title.textContent = str.title;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "close-btn";
  closeBtn.title = str.dismiss;
  closeBtn.setAttribute("aria-label", str.dismissAria);
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", () => {
    unlockBannerDismissed = true;
    removeUnlockBanner();
  });

  top.appendChild(title);
  top.appendChild(closeBtn);

  const desc = document.createElement("p");
  desc.className = "desc";
  desc.textContent = str.desc;

  const unlockBtn = document.createElement("button");
  unlockBtn.type = "button";
  unlockBtn.className = hasPasskey ? "unlock-btn passkey" : "unlock-btn";
  unlockBtn.textContent = hasPasskey ? str.unlockPasskey : str.unlockPassword;

  unlockBtn.addEventListener("click", async () => {
    unlockBtn.disabled = true;
    const res = await sendBgMessage({ type: "OPEN_UNLOCK_WINDOW" });
    unlockBtn.disabled = false;
    if (res && res.alreadyUnlocked) {
      removeUnlockBanner();
      fillFields(true);
    }
  });

  card.appendChild(top);
  card.appendChild(desc);
  card.appendChild(unlockBtn);

  shadow.appendChild(style);
  shadow.appendChild(card);
  document.body.appendChild(host);
}

// Find ID+OTP and MailHuji+OTP fields by their exact IDs and fill them using ephemeral values from background
async function fillFields(forceRefresh = false) {
  if (isFilling) return;
  const idInput = document.getElementById("hujicc-otp-username");
  const otpPassInput = document.getElementById("hujicc-otp-password");
  const mailInput = document.getElementById("hujicc-username");
  const mailPassInput = document.getElementById("hujicc-password-input");

  if (!idInput && !otpPassInput && !mailInput && !mailPassInput) return;

  const currentWindow = Math.floor(Date.now() / 30000);
  const currentWindowStr = String(currentWindow);
  if (!forceRefresh && lastFilledWindow === currentWindowStr) {
    return;
  }

  const needsId = Boolean(idInput && (forceRefresh || !idInput.dataset.autoFilled));
  const needsMail = Boolean(mailInput && (forceRefresh || !mailInput.dataset.autoFilled));
  const needsOtpPass = Boolean(
    otpPassInput &&
      (forceRefresh ||
        !otpPassInput.dataset.autoFilled ||
        otpPassInput.dataset.otpWindow !== currentWindowStr)
  );
  const needsMailPass = Boolean(
    mailPassInput &&
      (forceRefresh ||
        !mailPassInput.dataset.autoFilled ||
        mailPassInput.dataset.otpWindow !== currentWindowStr)
  );

  if (!needsId && !needsMail && !needsOtpPass && !needsMailPass) return;

  isFilling = true;
  try {
    const data = await sendBgMessage({ type: "GET_FILL_DATA" });
    if (!data || !data.ok) return;

    if (data.enabled === false) {
      removeUnlockBanner();
      return;
    }

    if (data.locked) {
      showUnlockBanner(Boolean(data.hasPasskey), data.language, data.theme);
      return;
    }

    removeUnlockBanner();

    const windowStr = String(data.window || currentWindow);
    lastFilledWindow = windowStr;

    if (idInput && needsId && data.idNumber) {
      setInputValue(idInput, data.idNumber);
    }

    if (mailInput && needsMail && data.mailAddress) {
      setInputValue(mailInput, data.mailAddress);
    }

    if (otpPassInput && needsOtpPass && data.passwordValue) {
      otpPassInput.dataset.otpWindow = windowStr;
      setInputValue(otpPassInput, data.passwordValue);
    }

    if (mailPassInput && needsMailPass && data.passwordValue) {
      mailPassInput.dataset.otpWindow = windowStr;
      setInputValue(mailPassInput, data.passwordValue);
    }
  } catch (err) {
    console.error("[Auto Prefix OTP] Failed to fill fields:", err);
  } finally {
    isFilling = false;
  }
}

// Run immediately and watch for dynamically loaded login forms
fillFields();
if (document.body) {
  const observer = new MutationObserver(() => fillFields());
  observer.observe(document.body, { childList: true, subtree: true });
}

// Refresh OTP automatically when the 30-second TOTP window rotates
let lastCheckedWindow = Math.floor(Date.now() / 30000);
setInterval(() => {
  const nowWindow = Math.floor(Date.now() / 30000);
  if (nowWindow !== lastCheckedWindow) {
    lastCheckedWindow = nowWindow;
    fillFields();
  }
}, 1000);

// Re-fill immediately when settings are saved or the vault is unlocked
if (extAPI.runtime && extAPI.runtime.onMessage) {
  extAPI.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "REFILL_FIELDS") {
      unlockBannerDismissed = false;
      fillFields(true);
    }
  });
}

if (extAPI.storage && extAPI.storage.onChanged) {
  extAPI.storage.onChanged.addListener(() => {
    fillFields(true);
  });
}
