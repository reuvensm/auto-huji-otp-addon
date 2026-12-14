(function (root) {
  "use strict";

  const VALID_LANGS = ["en", "he"];
  const VALID_THEMES = ["system", "light", "dark"];

  function normalizeLang(lang) {
    if (lang === "he" || lang === "en") return lang;
    return "he";
  }

  function detectDefaultLang() {
    return "he";
  }

  function normalizeTheme(theme) {
    if (VALID_THEMES.includes(theme)) return theme;
    return "system";
  }

  const TRANSLATIONS = {
    en: {
      // Page titles & header
      pageTitleSettings: "Auto Prefix OTP - Settings",
      pageTitleUnlock: "Auto Prefix OTP - Passkey Verification",
      subtitle: "Login credentials & TOTP generator",
      lockNowBtn: "🔒 Lock",
      lockNowTitle: "Lock vault now",
      enabledSwitchTitle: "Enable or pause automatic form filling",

      // Appearance & language toolbar
      themeGroupLabel: "Color scheme",
      themeSystem: "System",
      themeSystemTitle: "Use system color scheme",
      themeLight: "Light",
      themeLightTitle: "Light color scheme",
      themeDark: "Dark",
      themeDarkTitle: "Dark color scheme",
      langGroupLabel: "Language",

      // How to Start manual
      howToStartTitle: "How to Start",
      howToStartSubtitle: "Step-by-step setup guide",
      manualIntro:
        "New here? Set this up once in 2 minutes — afterwards, the extension automatically fills your ID and temporary verification code every time you visit the Hebrew University login page.",
      manualStep1Title: "Generate your HUJI OTP code",
      manualStep1Body:
        "Open the official Hebrew University OTP guide below and follow its instructions to create a new Google Authenticator card. Keep the page showing your QR code open (it closes automatically after about 2 minutes).",
      manualHujiLink: "Open HUJI OTP Generation & Setup Guide ↗",
      manualStep1Tip:
        "Tip: You can also scan the same QR code with Google Authenticator on your phone so you always have a backup.",
      manualStep2Title: "Enter your ID Number (and optional email)",
      manualStep2Body:
        "Type your 9-digit Israeli ID number in the ID Number box below. If you also log in with your MailHuji address (name@mail.huji.ac.il), enter it in MailHuji Address.",
      manualStep3Title: "Enter your 4-digit PIN Prefix",
      manualStep3Body:
        "On the HUJI QR code page, look right above the QR code for \"הקוד המוביל של הכרטיס\" (your 4-digit PIN prefix) and type it into Password / PIN Prefix below. Click ? next to the field to see an example picture.",
      manualStep4Title: "Paste or upload the QR code",
      manualStep4Body:
        "Take a screenshot of the QR code ({screenshotShortcut}), click anywhere in this popup, and press {pasteShortcut} — or click Paste Image / Upload QR Image. As soon as it's read, a live 6-digit code will appear under Live OTP Preview.",
      manualStep5Title: "You're ready to log in!",
      manualStep5Body:
        "Autosave is turned on by default, so everything saves automatically as you type (if you turn Autosave off, click Save Settings). Next time you open a HUJI login page, your fields will fill in automatically.",
      manualPrivacyNote:
        "100% Private: All data stays locally in your browser and is never sent anywhere. Use the top switch anytime to pause auto-fill, or open Vault Encryption below to protect your details with a Master Password or Windows Hello / Touch ID.",

      // Locked view
      vaultLockedTitle: "Vault Locked",
      vaultLockedDesc:
        "Unlock to view live OTP codes and auto-fill the HUJI login page.",
      unlockWithPasskey: "Unlock with Windows Hello / Passkey",
      orUnlockWithPassword: "or unlock with Master Password",
      enterMasterPassword: "Enter Master Password",
      showBtn: "Show",
      hideBtn: "Hide",
      showHidePasswordTitle: "Show/Hide Password",
      showHidePrefixTitle: "Show/Hide Prefix",
      showHideSecretTitle: "Show/Hide Secret",
      unlockVaultBtn: "Unlock Vault",
      forgotPasswordBtn: "Forgot password? Reset & clear vault",
      resetConfirmText:
        "This permanently deletes your encrypted ID, MailHuji address, PIN prefix, and TOTP secret. Continue?",
      resetConfirmYes: "Yes, Reset Vault",
      cancelBtn: "Cancel",

      // Main form fields
      idLabel: "ID Number",
      idPlaceholder: "e.g. 123456789",
      idBadgeDefault: "9 digits",
      idBadgeValid: "✓ 9 digits",
      idBadgePartial: "{count}/9 digits",
      idHintDefault: "Auto-filled into the 9-digit ID field",
      idHintError: "ID number should be 9 numeric digits",

      mailLabel: "MailHuji Address",
      mailPlaceholder: "e.g. name@mail.huji.ac.il",
      mailBadgeDefault: "Optional",
      mailBadgeValid: "✓ Valid email",
      mailBadgeWarn: "Check email",
      mailHintDefault: "Auto-filled into the MailHuji email + OTP login form",
      mailHintError: "Enter a valid MailHuji address (e.g. name@mail.huji.ac.il)",

      prefixLabel: "Password / PIN Prefix",
      prefixHelpAria: "Where to find PIN Prefix",
      prefixHelpTitle: "Where to set your PIN Prefix",
      prefixPlaceholder: "e.g. 1234",
      prefixHint: "Prepended before the 6-digit OTP code",

      secretLabel: "TOTP Secret (Base32)",
      secretHelpAria: "Where to find QR Code or Secret",
      secretHelpTitle: "Where to find your QR Code & Secret",
      qrUploadBtn: "Upload QR Image",
      qrUploadTitle: "Choose a QR code image file",
      secretPlaceholder: "Base32 key or paste otpauth:// link",
      qrPasteStrong: "Paste QR Code ({shortcut})",
      qrDropTrailing: "or drop QR image here",
      qrDropzoneTitle:
        "Click and press {shortcut} to paste a QR code screenshot, or drag & drop an image",
      pasteImageBtn: "Paste Image",
      secretHintDefault: "Base32 key (A–Z, 2–7) or scan/paste QR code (otpauth://...)",

      // Preview card
      liveOtpPreview: "Live OTP Preview",
      previewErrorCode: "ERROR",
      timerSeconds: "{sec}s",
      timerEmpty: "--s",
      copyOtpBtn: "OTP",
      copyOtpTitle: "Copy 6-digit OTP",
      copyFullBtn: "Copy Full",
      copyFullTitle: "Copy Prefix + OTP",
      copiedBtn: "Copied!",

      // Actions & Autosave
      autoSaveLabel: "Autosave",
      autoSaveTitle: "Automatically save changes without clicking Save",
      saveBtn: "Save Settings",
      clearBtn: "Clear",
      clearBtnTitle: "Clear saved credentials",

      // Security & Vault card
      vaultSummaryTitle: "🛡️ Vault Encryption & Biometrics",
      vaultHelpAria: "What is Vault Encryption?",
      vaultHelpTitle: "What is Vault Encryption?",
      vaultHelpDesc1:
        "By default, your ID, MailHuji address, PIN prefix, and TOTP secret are stored locally in standard browser storage.",
      vaultHelpDesc2:
        "Enabling <strong>Vault Encryption</strong> encrypts all of them on disk with <strong>AES-256-GCM</strong> using a Master Password (PBKDF2-SHA256) plus optional <strong>Windows Hello / Touch ID / Passkey</strong> unlock (WebAuthn PRF). While unlocked, the key stays in RAM only and locks automatically.",
      securityBadgeOff: "Off",
      securityBadgeAes: "AES-256 Active",
      securityBadgeAesPasskey: "AES-256 + Passkey",
      securitySetupNote:
        "Encrypt your ID, MailHuji address, PIN prefix, and TOTP secret locally with <strong>AES-256-GCM</strong> (PBKDF2-SHA256). Once enabled, you can also unlock with <strong>Windows Hello / Touch ID / Passkey</strong> (WebAuthn PRF).",
      createMasterPwPlaceholder: "Create Master Password (min 6 chars)",
      confirmMasterPwPlaceholder: "Confirm Master Password",
      autoLockLabel: "Auto-lock",
      autoLockTimerLabel: "Auto-lock timer",
      autoLockAfterLogin: "After every login",
      autoLock15m: "After 15 minutes",
      autoLock1h: "After 1 hour",
      autoLock8h: "After 8 hours",
      autoLockBrowserClose: "When browser closes",
      enableVaultBtn: "Enable Vault Lock (AES-256)",
      passkeyLabel: "Windows Hello / Passkey",
      passkeyNotSet: "Not set",
      passkeyEnabled: "✓ Enabled",
      passkeySetUpBtn: "Set Up",
      passkeyReplaceBtn: "Replace",
      passkeyRemoveBtn: "Remove",
      passkeyHintDefault:
        "Uses WebAuthn PRF for biometric or FIDO2 security key unlock (Master Password remains your recovery fallback).",
      changePasswordBtn: "Change Password",
      disableVaultBtn: "Disable Vault Lock",
      currentMasterPwPlaceholder: "Current Master Password",
      newMasterPwPlaceholder: "New Master Password (min 6 chars)",
      confirmNewPwPlaceholder: "Confirm New Password",
      updateMasterPwBtn: "Update Master Password",
      disableVaultNote:
        "Confirm your Master Password to decrypt and revert to standard unencrypted local storage.",

      // Export & Import Backup panel
      backupSummaryTitle: "💾 Export & Import Settings",
      backupExportHeading: "Export Settings",
      backupExportDesc:
        "Save your credentials and preferences to a backup file to transfer to another browser or device.",
      backupPlainToggle: "Export without encryption (not recommended)",
      backupPlainWarningTitle: "⚠️ WARNING: Unencrypted Export!",
      backupPlainWarningBody:
        "This file is being exported WITHOUT encryption. Anyone who gets hold of this file will be able to read your ID, PIN prefix, and TOTP secret — and could potentially access your account!",
      backupPasswordPlaceholder: "Backup password (min 6 chars)",
      backupPasswordConfirmPlaceholder: "Confirm backup password",
      backupExportEncryptedBtn: "🔒 Export Encrypted File",
      backupExportPlainBtn: "⚠️ Export Without Encryption",
      backupImportHeading: "Import Settings",
      backupImportDesc:
        "Restore settings from a previously exported .json backup file (encrypted or plain).",
      backupImportChooseBtn: "📂 Choose Backup File (.json)",
      backupImportFileLabel: "Encrypted file: {file}",
      backupImportPwPlaceholder: "Enter backup password",
      backupImportDecryptBtn: "Decrypt & Import",
      statusBackupPwMin: "Backup password must be at least 6 characters.",
      statusBackupPwMismatch: "Backup passwords do not match.",
      statusBackupEncrypting: "Encrypting backup...",
      statusBackupExportedEncrypted: "✓ Encrypted backup downloaded!",
      statusBackupExportedPlain: "✓ Unencrypted backup downloaded.",
      statusBackupExportFailed: "Failed to export settings.",
      statusBackupReading: "Reading backup file...",
      statusBackupDecrypting: "Decrypting backup...",
      statusBackupImported: "✓ Settings imported successfully!",
      statusBackupInvalidFile: "Invalid backup file format.",
      statusBackupWrongPassword: "Incorrect backup password.",
      statusBackupImportFailed: "Failed to import settings.",
      statusBackupEnterPw: "Enter the backup password.",

      // Footer
      footerLocalPlain: "🔒 Stored 100% locally on this browser. Never sent over the network.",
      footerLocalEncrypted: "🔐 Encrypted locally with AES-256-GCM. Never sent over the network.",
      openSourceLink: "Open Source",
      openSourceTitle: "View open-source code on GitHub",
      kofiLink: "Support on Ko-fi",
      kofiTitle: "Support development on Ko-fi",

      // Status & feedback messages
      statusAutoSaved: "✓ Auto-saved",
      statusAutoSavedEncrypted: "✓ Auto-saved & encrypted",
      statusSaved: "Settings saved!",
      statusSavedEncrypted: "Saved & encrypted!",
      statusCleared: "Cleared!",
      statusAutoFillEnabled: "Auto-fill enabled",
      statusAutoFillPaused: "Auto-fill paused",
      statusAutoSaveEnabled: "Autosave enabled",
      statusAutoSaveDisabled: "Autosave disabled",
      statusScanningQr: "Scanning QR...",
      statusQrLoaded: "✓ Secret loaded from QR!",
      statusUriLoaded: "✓ Secret loaded from URI!",
      statusClipboardLoaded: "✓ Secret loaded from clipboard!",
      statusQrReadyToSave: "✓ Secret read — click Save Settings",
      statusQrNoSecret: "QR code has no secret",
      statusQrNotFound: "No QR code found in image",
      statusImageLoadFailed: "Could not load image",
      statusQrReadFailed: "Could not read QR code",
      statusNoClipboardQr: "No QR image in clipboard",
      statusPressShortcutPaste: "Press {shortcut} to paste QR",
      statusDropImageFile: "Please drop an image file",
      statusInvalidBase32: "Invalid Base32 secret",
      statusInvalidBase32Char: "Invalid Base32 character: \"{char}\"",
      statusEmptyBase32: "Empty Base32 secret",
      statusInvalidUriSecret: "Invalid secret in URI",
      statusFailedSaveSetting: "Failed to save setting",
      statusFailedSaveSettings: "Failed to save settings",
      statusFailedSaveSecret: "Failed to save secret",
      statusFailedClear: "Failed to clear settings",
      statusFailedCopy: "Failed to copy",
      statusFailedLoadState: "Failed to load settings — try reloading the extension",
      statusReloadBg: "Reload the extension to update background service",
      statusVaultReset: "Vault reset.",

      // Security & Unlock status messages
      statusEnterMasterPw: "Enter your Master Password.",
      statusDerivingKey: "Deriving key & unlocking...",
      statusIncorrectMasterPw: "Incorrect Master Password.",
      statusUnlockFailed: "Unlock failed.",
      statusWaitingPasskey: "Waiting for Windows Hello / Passkey...",
      statusNoPasskeyEnrolled: "No passkey is enrolled.",
      statusFailedUnlockVault: "Failed to unlock vault.",
      statusPasskeyUnlockFailed: "Passkey unlock failed.",
      statusPwMinLength: "Master Password must be at least 6 characters.",
      statusPwMismatch: "Passwords do not match.",
      statusFixSecretBeforeEncrypt: "Fix invalid Base32 secret before encrypting.",
      statusEncryptingVault: "Encrypting vault (PBKDF2-SHA256)...",
      statusFailedEnableVault: "Failed to enable Vault Lock.",
      statusVaultEnabledSuccess:
        "✓ Vault encrypted with AES-256-GCM! You can now add Windows Hello / Passkey below.",
      statusAutoLockUpdated: "✓ Auto-lock updated.",
      statusFailedAutoLock: "Failed to update auto-lock.",
      statusVaultMustBeUnlocked: "Vault must be unlocked to set up a passkey.",
      statusFailedSavePasskey: "Failed to save passkey.",
      statusPasskeyEnabledSuccess: "✓ Windows Hello / Passkey enabled!",
      statusCouldNotEnablePasskey: "Could not enable passkey.",
      statusPasskeyRemoved: "Passkey removed. Master Password still active.",
      statusFailedRemovePasskey: "Failed to remove passkey.",
      statusEnterCurrentPw: "Enter your current Master Password.",
      statusNewPwMinLength: "New password must be at least 6 characters.",
      statusNewPwMismatch: "New passwords do not match.",
      statusUpdatingMasterPw: "Updating Master Password...",
      statusFailedChangePw: "Failed to change password.",
      statusMasterPwUpdated: "✓ Master Password updated!",
      statusEnterPwToConfirm: "Enter your Master Password to confirm.",
      statusDecryptingVault: "Decrypting vault...",
      statusVaultDisabled: "Vault Lock disabled. Credentials reverted to standard local storage.",
      statusFailedDisableVault: "Failed to disable Vault Lock.",

      // Standalone unlock.html
      unlockHeaderDefault: "Passkey Verification",
      unlockSubtitleDefault: "Windows Hello, Touch ID, Face ID & Security Keys",
      unlockDescDefault: "Click the button below to continue with your device authenticator.",
      unlockActionDefault: "Verify with Windows Hello / Passkey",
      useMasterPwInstead: "Use Master Password instead",
      unlockWithPwBtn: "Unlock with Password",
      enrollHeader: "Enable Biometric / Passkey Unlock",
      enrollSubtitle: "WebAuthn PRF (Windows Hello, Touch ID, Security Key)",
      enrollDesc:
        "Create a local passkey so you can unlock your encrypted vault with Windows Hello, Touch ID, Face ID, or a FIDO2 security key.",
      enrollActionBtn: "Set Up Windows Hello / Passkey",
      enrollLockedError: "Vault is locked. Unlock it first from the extension popup.",
      unlockTitleMode: "Unlock Auto Prefix OTP",
      unlockSubtitleMode: "Verify your identity to unlock the vault",
      unlockAlreadyUnlocked: "Vault is already unlocked!",
      unlockPasswordOnlyDesc: "Enter your Master Password to unlock your vault for this session.",
      unlockAutoPasskeyDesc:
        "Launching Windows Hello / Passkey… If it fails or you cancel, you can unlock with your Master Password.",
      unlockRetryPasskeyBtn: "Retry Windows Hello / Passkey",
      unlockEnrollSuccessClosing: "✓ Windows Hello / Passkey enabled! Closing...",
      unlockSuccessClosing: "✓ Vault unlocked! Closing...",
      unlockUnlocking: "Unlocking...",
      unlockBgUnreachable: "Could not reach extension background service.",
      unlockVaultNotEnabled: "Vault Lock is not enabled.",
      unlockAuthFailed: "Authentication failed.",

      // Vault / WebAuthn / Background error messages
      errWebAuthnUnavailable: "WebAuthn is not available in this browser.",
      errPrfUnsupported: "This browser does not report WebAuthn PRF support.",
      errPasskeyCancelled: "Passkey setup was cancelled or timed out.",
      errFirefoxWebAuthn:
        "Firefox 150+ is required for passkey unlock on extension pages. Update Firefox or use your Master Password.",
      errBrowserBlocksWebAuthn:
        "This browser blocks WebAuthn on extension pages. Your Master Password still protects your vault.",
      errPrfNotSupportedAuth:
        "Your authenticator does not support WebAuthn PRF (encryption keys). Update Windows 11 / browser or use a PRF-capable security key.",
      errVerificationCancelled: "Verification was cancelled. Please try again.",
      errNoPrfKeyMaterial:
        "Your authenticator did not return WebAuthn PRF key material. Master Password unlock remains available.",
      errBiometricCancelled: "Biometric / passkey unlock was cancelled.",
      errPasskeyDecryptFailed:
        "Passkey could not decrypt this vault. Please unlock with your Master Password.",
      errVaultLockedSave: "Vault is locked. Unlock before saving settings.",
      errCurrentPwIncorrect: "Current Master Password is incorrect."
    },

    he: {
      // Page titles & header
      pageTitleSettings: "Auto Prefix OTP - הגדרות",
      pageTitleUnlock: "Auto Prefix OTP - אימות מפתח גישה",
      subtitle: "פרטי התחברות ומחולל קוד OTP",
      lockNowBtn: "🔒 נעל",
      lockNowTitle: "נעילת הכספת עכשיו",
      enabledSwitchTitle: "הפעלה או השהיה של מילוי אוטומטי",

      // Appearance & language toolbar
      themeGroupLabel: "ערכת צבעים",
      themeSystem: "מערכת",
      themeSystemTitle: "התאם לערכת הנושא של המערכת",
      themeLight: "בהיר",
      themeLightTitle: "מצב בהיר",
      themeDark: "כהה",
      themeDarkTitle: "מצב כהה",
      langGroupLabel: "שפה",

      // How to Start manual
      howToStartTitle: "איך מתחילים?",
      howToStartSubtitle: "מדריך הגדרה שלב-אחר-שלב",
      manualIntro:
        "חדשים כאן? בצעו הגדרה חד-פעמית קצרה של כ-2 דקות — ולאחר מכן התוסף ימלא אוטומטית את תעודת הזהות ואת קוד האימות הזמני בכל כניסה לאתרי האוניברסיטה העברית.",
      manualStep1Title: "הנפקת קוד QR וקוד מוביל באתר האוניברסיטה",
      manualStep1Body:
        "פתחו את המדריך הרשמי של האוניברסיטה העברית בקישור למטה ופעלו לפי ההנחיות ליצירת כרטיס Google Authenticator. השאירו את הדף עם קוד ה-QR פתוח (הוא נסגר אוטומטית לאחר כ-2 דקות).",
      manualHujiLink: "פתיחת דף הנפקת קוד ה-OTP של האוניברסיטה ↗",
      manualStep1Tip:
        "טיפ: מומלץ לסרוק את אותו קוד QR גם באפליקציית Google Authenticator בטלפון, כדי שיהיה לכם גיבוי תמיד.",
      manualStep2Title: "הזנת מספר תעודת זהות (ומייל אוניברסיטאי)",
      manualStep2Body:
        "הזינו את מספר תעודת הזהות שלכם (9 ספרות) בשדה \"מספר תעודת זהות\" למטה. אם אתם מתחברים גם עם כתובת המייל של האוניברסיטה (name@mail.huji.ac.il), ניתן להזין אותה בשדה \"כתובת MailHuji\".",
      manualStep3Title: "הזנת הקוד המוביל (4 ספרות)",
      manualStep3Body:
        "בדף קוד ה-QR של האוניברסיטה, מצאו את 4 הספרות שמופיעות ליד \"הקוד המוביל של הכרטיס\" ממש מעל ה-QR, והקלידו אותן בשדה \"קוד מוביל (PIN)\" למטה. לחצו על ? ליד השדה כדי לראות צילום מסך לדוגמה.",
      manualStep4Title: "הדבקה או העלאה של קוד ה-QR",
      manualStep4Body:
        "צלמו צילום מסך של קוד ה-QR ({screenshotShortcut}), לחצו בתוך חלון התוסף והקישו {pasteShortcut} — או לחצו על \"הדבק תמונה\" / \"העלאת תמונת QR\". ברגע שהקוד ייקלט, יופיע קוד חי בן 6 ספרות ב\"תצוגה חיה של קוד OTP\".",
      manualStep5Title: "סיימתם — הכל מוכן!",
      manualStep5Body:
        "שמירה אוטומטית פועלת כברירת מחדל, כך שכל שינוי נשמר מיד (אם תכבו אותה, לחצו על \"שמירת הגדרות\"). בפעם הבאה שתיכנסו לדף ההתחברות של האוניברסיטה, הפרטים ימולאו אוטומטית!",
      manualPrivacyNote:
        "100% פרטיות: כל הפרטים נשמרים מקומית בדפדפן שלכם בלבד ולעולם אינם נשלחים לרשת. ניתן להשהות מילוי אוטומטי בכל רגע במתג שבראש החלון, או להפעיל הצפנת כספת למטה לנעילה עם סיסמה ראשית או Windows Hello / Touch ID.",

      // Locked view
      vaultLockedTitle: "הכספת נעולה",
      vaultLockedDesc:
        "פתחו את הכספת כדי לצפות בקודי ה-OTP ולמלא אוטומטית את דף ההתחברות של האוניברסיטה.",
      unlockWithPasskey: "פתיחה עם Windows Hello / מפתח גישה",
      orUnlockWithPassword: "או פתיחה באמצעות סיסמה ראשית",
      enterMasterPassword: "הזינו סיסמה ראשית",
      showBtn: "הצג",
      hideBtn: "הסתר",
      showHidePasswordTitle: "הצג/הסתר סיסמה",
      showHidePrefixTitle: "הצג/הסתר קוד מוביל",
      showHideSecretTitle: "הצג/הסתר מפתח סודי",
      unlockVaultBtn: "פתיחת כספת",
      forgotPasswordBtn: "שכחתם סיסמה? איפוס וניקוי הכספת",
      resetConfirmText:
        "פעולה זו תמחק לצמיתות את מספר תעודת הזהות, כתובת ה-MailHuji, הקוד המוביל ומפתח ה-OTP המוצפנים. להמשיך?",
      resetConfirmYes: "כן, אפס כספת",
      cancelBtn: "ביטול",

      // Main form fields
      idLabel: "מספר תעודת זהות",
      idPlaceholder: "לדוגמה: 123456789",
      idBadgeDefault: "9 ספרות",
      idBadgeValid: "✓ 9 ספרות",
      idBadgePartial: "{count}/9 ספרות",
      idHintDefault: "ממולא אוטומטית בשדה תעודת הזהות (9 ספרות)",
      idHintError: "מספר תעודת הזהות צריך להכיל 9 ספרות",

      mailLabel: "כתובת MailHuji",
      mailPlaceholder: "לדוגמה: name@mail.huji.ac.il",
      mailBadgeDefault: "אופציונלי",
      mailBadgeValid: "✓ אימייל תקין",
      mailBadgeWarn: "בדקו כתובת",
      mailHintDefault: "ממולא אוטומטית בטופס ההתחברות עם MailHuji + OTP",
      mailHintError: "הזינו כתובת MailHuji תקינה (לדוגמה: name@mail.huji.ac.il)",

      prefixLabel: "קוד מוביל (PIN)",
      prefixHelpAria: "היכן למצוא את הקוד המוביל",
      prefixHelpTitle: "היכן מופיע הקוד המוביל של הכרטיס",
      prefixPlaceholder: "לדוגמה: 1234",
      prefixHint: "מתווסף לפני קוד ה-OTP בן 6 הספרות",

      secretLabel: "מפתח OTP סודי (Base32)",
      secretHelpAria: "היכן למצוא את קוד ה-QR או המפתח",
      secretHelpTitle: "היכן מופיעים קוד ה-QR והמפתח הסודי",
      qrUploadBtn: "העלאת תמונת QR",
      qrUploadTitle: "בחירת קובץ תמונה של קוד QR",
      secretPlaceholder: "מפתח Base32 או הדבקת קישור otpauth://",
      qrPasteStrong: "הדבקת קוד QR ({shortcut})",
      qrDropTrailing: "או גרירת תמונת QR לכאן",
      qrDropzoneTitle:
        "לחצו כאן והקישו {shortcut} להדבקת צילום מסך של קוד QR, או גררו תמונה",
      pasteImageBtn: "הדבק תמונה",
      secretHintDefault: "מפתח Base32 (אותיות A–Z, ספרות 2–7) או סריקה/הדבקה של קוד QR",

      // Preview card
      liveOtpPreview: "תצוגה חיה של קוד OTP",
      previewErrorCode: "שגיאה",
      timerSeconds: "{sec} שנ׳",
      timerEmpty: "--",
      copyOtpBtn: "קוד",
      copyOtpTitle: "העתקת קוד OTP בן 6 ספרות",
      copyFullBtn: "העתק מלא",
      copyFullTitle: "העתקת קוד מוביל + OTP",
      copiedBtn: "הועתק!",

      // Actions & Autosave
      autoSaveLabel: "שמירה אוטומטית",
      autoSaveTitle: "שמירת שינויים אוטומטית ללא צורך בלחיצה על שמירה",
      saveBtn: "שמירת הגדרות",
      clearBtn: "ניקוי",
      clearBtnTitle: "ניקוי הפרטים השמורים",

      // Security & Vault card
      vaultSummaryTitle: "🛡️ הצפנת כספת וביומטריה",
      vaultHelpAria: "מהי הצפנת כספת?",
      vaultHelpTitle: "מהי הצפנת כספת?",
      vaultHelpDesc1:
        "כברירת מחדל, תעודת הזהות, כתובת ה-MailHuji, הקוד המוביל ומפתח ה-OTP נשמרים מקומית באחסון הרגיל של הדפדפן.",
      vaultHelpDesc2:
        "הפעלת <strong>הצפנת כספת</strong> מצפינה את כולם על הדיסק באמצעות <strong>AES-256-GCM</strong> עם סיסמה ראשית (PBKDF2-SHA256) ואפשרות לפתיחה עם <strong>Windows Hello / Touch ID / מפתח גישה</strong> (WebAuthn PRF). כשהכספת פתוחה, המפתח נשמר בזיכרון RAM בלבד וננעל אוטומטית.",
      securityBadgeOff: "כבוי",
      securityBadgeAes: "AES-256 פעיל",
      securityBadgeAesPasskey: "AES-256 + מפתח גישה",
      securitySetupNote:
        "הצפינו מקומית את תעודת הזהות, כתובת ה-MailHuji, הקוד המוביל ומפתח ה-OTP באמצעות <strong>AES-256-GCM</strong> (PBKDF2-SHA256). לאחר ההפעלה ניתן להוסיף פתיחה עם <strong>Windows Hello / Touch ID / מפתח גישה</strong>.",
      createMasterPwPlaceholder: "יצירת סיסמה ראשית (לפחות 6 תווים)",
      confirmMasterPwPlaceholder: "אימות סיסמה ראשית",
      autoLockLabel: "נעילה אוטומטית",
      autoLockTimerLabel: "זמן לנעילה אוטומטית",
      autoLockAfterLogin: "לאחר כל התחברות",
      autoLock15m: "לאחר 15 דקות",
      autoLock1h: "לאחר שעה",
      autoLock8h: "לאחר 8 שעות",
      autoLockBrowserClose: "בסגירת הדפדפן",
      enableVaultBtn: "הפעלת נעילת כספת (AES-256)",
      passkeyLabel: "Windows Hello / מפתח גישה",
      passkeyNotSet: "לא מוגדר",
      passkeyEnabled: "✓ פעיל",
      passkeySetUpBtn: "הגדרה",
      passkeyReplaceBtn: "החלפה",
      passkeyRemoveBtn: "הסרה",
      passkeyHintDefault:
        "משתמש ב-WebAuthn PRF לפתיחה ביומטרית או במפתח אבטחה FIDO2 (הסיסמה הראשית נשארת כגיבוי לשחזור).",
      changePasswordBtn: "שינוי סיסמה",
      disableVaultBtn: "ביטול נעילת כספת",
      currentMasterPwPlaceholder: "סיסמה ראשית נוכחית",
      newMasterPwPlaceholder: "סיסמה ראשית חדשה (לפחות 6 תווים)",
      confirmNewPwPlaceholder: "אימות סיסמה חדשה",
      updateMasterPwBtn: "עדכון סיסמה ראשית",
      disableVaultNote:
        "אמתו את הסיסמה הראשית כדי לפענח ולחזור לאחסון מקומי רגיל ללא הצפנה.",

      // Export & Import Backup panel
      backupSummaryTitle: "💾 ייצוא וייבוא הגדרות",
      backupExportHeading: "ייצוא הגדרות",
      backupExportDesc:
        "שמרו את פרטי ההתחברות וההעדפות שלכם לקובץ גיבוי כדי להעביר לדפדפן או מכשיר אחר.",
      backupPlainToggle: "ייצוא ללא הצפנה (לא מומלץ)",
      backupPlainWarningTitle: "⚠️ אזהרה: ייצוא ללא הצפנה!",
      backupPlainWarningBody:
        "הקובץ מיוצא ללא הצפנה כלל. כל מי שיגיע לידיו הקובץ יוכל לראות את תעודת הזהות, הקוד המוביל ומפתח ה-OTP שלכם — ועלול לקבל גישה לחשבון שלכם!",
      backupPasswordPlaceholder: "סיסמה לגיבוי (לפחות 6 תווים)",
      backupPasswordConfirmPlaceholder: "אימות סיסמת הגיבוי",
      backupExportEncryptedBtn: "🔒 ייצוא קובץ מוצפן",
      backupExportPlainBtn: "⚠️ ייצוא ללא הצפנה",
      backupImportHeading: "ייבוא הגדרות",
      backupImportDesc:
        "שחזרו הגדרות מקובץ גיבוי (.json) שיוצא בעבר (מוצפן או ללא הצפנה).",
      backupImportChooseBtn: "📂 בחירת קובץ גיבוי (.json)",
      backupImportFileLabel: "קובץ מוצפן: {file}",
      backupImportPwPlaceholder: "הזינו את סיסמת הגיבוי",
      backupImportDecryptBtn: "פענוח וייבוא",
      statusBackupPwMin: "סיסמת הגיבוי חייבת להכיל לפחות 6 תווים.",
      statusBackupPwMismatch: "סיסמאות הגיבוי אינן תואמות.",
      statusBackupEncrypting: "מצפין קובץ גיבוי...",
      statusBackupExportedEncrypted: "✓ קובץ הגיבוי המוצפן הורד!",
      statusBackupExportedPlain: "✓ קובץ הגיבוי (ללא הצפנה) הורד.",
      statusBackupExportFailed: "ייצוא ההגדרות נכשל.",
      statusBackupReading: "קורא את קובץ הגיבוי...",
      statusBackupDecrypting: "מפענח קובץ גיבוי...",
      statusBackupImported: "✓ ההגדרות יובאו בהצלחה!",
      statusBackupInvalidFile: "פורמט קובץ גיבוי לא תקין.",
      statusBackupWrongPassword: "סיסמת הגיבוי שגויה.",
      statusBackupImportFailed: "ייבוא ההגדרות נכשל.",
      statusBackupEnterPw: "הזינו את סיסמת הגיבוי.",

      // Footer
      footerLocalPlain: "🔒 נשמר 100% מקומית בדפדפן זה. לעולם לא נשלח לרשת.",
      footerLocalEncrypted: "🔐 מוצפן מקומית ב-AES-256-GCM. לעולם לא נשלח לרשת.",
      openSourceLink: "קוד פתוח",
      openSourceTitle: "צפייה בקוד הפתוח ב-GitHub",
      kofiLink: "תמיכה ב-Ko-fi",
      kofiTitle: "תמיכה בפיתוח ב-Ko-fi",

      // Status & feedback messages
      statusAutoSaved: "✓ נשמר אוטומטית",
      statusAutoSavedEncrypted: "✓ נשמר והוצפן אוטומטית",
      statusSaved: "ההגדרות נשמרו!",
      statusSavedEncrypted: "נשמר והוצפן!",
      statusCleared: "הפרטים נוקו!",
      statusAutoFillEnabled: "מילוי אוטומטי הופעל",
      statusAutoFillPaused: "מילוי אוטומטי הושהה",
      statusAutoSaveEnabled: "שמירה אוטומטית הופעלה",
      statusAutoSaveDisabled: "שמירה אוטומטית כובתה",
      statusScanningQr: "סורק קוד QR...",
      statusQrLoaded: "✓ המפתח נטען מקוד ה-QR!",
      statusUriLoaded: "✓ המפתח נטען מהקישור!",
      statusClipboardLoaded: "✓ המפתח נטען מהלוח!",
      statusQrReadyToSave: "✓ המפתח נקלט — לחצו על שמירת הגדרות",
      statusQrNoSecret: "קוד ה-QR אינו מכיל מפתח סודי",
      statusQrNotFound: "לא נמצא קוד QR בתמונה",
      statusImageLoadFailed: "לא ניתן לטעון את התמונה",
      statusQrReadFailed: "לא ניתן לקרוא את קוד ה-QR",
      statusNoClipboardQr: "אין תמונת QR בלוח ההעתקה",
      statusPressShortcutPaste: "הקישו {shortcut} להדבקת קוד ה-QR",
      statusDropImageFile: "אנא גררו קובץ תמונה",
      statusInvalidBase32: "מפתח Base32 לא תקין",
      statusInvalidBase32Char: "תו Base32 לא תקין: \"{char}\"",
      statusEmptyBase32: "מפתח Base32 ריק",
      statusInvalidUriSecret: "מפתח לא תקין בקישור",
      statusFailedSaveSetting: "שמירת ההגדרה נכשלה",
      statusFailedSaveSettings: "שמירת ההגדרות נכשלה",
      statusFailedSaveSecret: "שמירת המפתח נכשלה",
      statusFailedClear: "ניקוי ההגדרות נכשל",
      statusFailedCopy: "ההעתקה נכשלה",
      statusFailedLoadState: "טעינת ההגדרות נכשלה — נסו לטעון מחדש את התוסף",
      statusReloadBg: "טענו מחדש את התוסף כדי לעדכן את שירות הרקע",
      statusVaultReset: "הכספת אופסה.",

      // Security & Unlock status messages
      statusEnterMasterPw: "הזינו את הסיסמה הראשית.",
      statusDerivingKey: "מפענח מפתח ופותח כספת...",
      statusIncorrectMasterPw: "סיסמה ראשית שגויה.",
      statusUnlockFailed: "פתיחת הכספת נכשלה.",
      statusWaitingPasskey: "ממתין ל-Windows Hello / מפתח גישה...",
      statusNoPasskeyEnrolled: "לא מוגדר מפתח גישה.",
      statusFailedUnlockVault: "פתיחת הכספת נכשלה.",
      statusPasskeyUnlockFailed: "פתיחה עם מפתח גישה נכשלה.",
      statusPwMinLength: "הסיסמה הראשית חייבת להכיל לפחות 6 תווים.",
      statusPwMismatch: "הסיסמאות אינן תואמות.",
      statusFixSecretBeforeEncrypt: "תקנו את מפתח ה-Base32 הלא תקין לפני ההצפנה.",
      statusEncryptingVault: "מצפין כספת (PBKDF2-SHA256)...",
      statusFailedEnableVault: "הפעלת נעילת הכספת נכשלה.",
      statusVaultEnabledSuccess:
        "✓ הכספת הוצפנה ב-AES-256-GCM! כעת ניתן להוסיף Windows Hello / מפתח גישה למטה.",
      statusAutoLockUpdated: "✓ זמן הנעילה האוטומטית עודכן.",
      statusFailedAutoLock: "עדכון הנעילה האוטומטית נכשל.",
      statusVaultMustBeUnlocked: "יש לפתוח את הכספת לפני הגדרת מפתח גישה.",
      statusFailedSavePasskey: "שמירת מפתח הגישה נכשלה.",
      statusPasskeyEnabledSuccess: "✓ Windows Hello / מפתח גישה הופעל!",
      statusCouldNotEnablePasskey: "לא ניתן היה להפעיל מפתח גישה.",
      statusPasskeyRemoved: "מפתח הגישה הוסר. הסיסמה הראשית עדיין פעילה.",
      statusFailedRemovePasskey: "הסרת מפתח הגישה נכשלה.",
      statusEnterCurrentPw: "הזינו את הסיסמה הראשית הנוכחית.",
      statusNewPwMinLength: "הסיסמה החדשה חייבת להכיל לפחות 6 תווים.",
      statusNewPwMismatch: "הסיסמאות החדשות אינן תואמות.",
      statusUpdatingMasterPw: "מעדכן סיסמה ראשית...",
      statusFailedChangePw: "שינוי הסיסמה נכשל.",
      statusMasterPwUpdated: "✓ הסיסמה הראשית עודכנה!",
      statusEnterPwToConfirm: "הזינו את הסיסמה הראשית לאישור.",
      statusDecryptingVault: "מפענח כספת...",
      statusVaultDisabled: "נעילת הכספת בוטלה. הפרטים הוחזרו לאחסון מקומי רגיל.",
      statusFailedDisableVault: "ביטול נעילת הכספת נכשל.",

      // Standalone unlock.html
      unlockHeaderDefault: "אימות מפתח גישה",
      unlockSubtitleDefault: "Windows Hello, Touch ID, Face ID ומפתחות אבטחה",
      unlockDescDefault: "לחצו על הכפתור למטה כדי להמשיך עם המאמת של המכשיר.",
      unlockActionDefault: "אימות עם Windows Hello / מפתח גישה",
      useMasterPwInstead: "השתמשו בסיסמה ראשית במקום",
      unlockWithPwBtn: "פתיחה עם סיסמה",
      enrollHeader: "הפעלת פתיחה ביומטרית / מפתח גישה",
      enrollSubtitle: "WebAuthn PRF (Windows Hello, Touch ID, מפתח אבטחה)",
      enrollDesc:
        "צרו מפתח גישה מקומי כדי לפתוח את הכספת המוצפנת עם Windows Hello, Touch ID, Face ID או מפתח אבטחה FIDO2.",
      enrollActionBtn: "הגדרת Windows Hello / מפתח גישה",
      enrollLockedError: "הכספת נעולה. פתחו אותה תחילה מחלון התוסף.",
      unlockTitleMode: "פתיחת Auto Prefix OTP",
      unlockSubtitleMode: "אמתו את זהותכם כדי לפתוח את הכספת",
      unlockAlreadyUnlocked: "הכספת כבר פתוחה!",
      unlockPasswordOnlyDesc: "הזינו את הסיסמה הראשית כדי לפתוח את הכספת להפעלה זו.",
      unlockAutoPasskeyDesc:
        "מפעיל את Windows Hello / מפתח גישה… במקרה של כישלון או ביטול, ניתן לפתוח באמצעות הסיסמה הראשית.",
      unlockRetryPasskeyBtn: "ניסיון חוזר עם Windows Hello / מפתח גישה",
      unlockEnrollSuccessClosing: "✓ Windows Hello / מפתח גישה הופעל! סוגר...",
      unlockSuccessClosing: "✓ הכספת נפתחה! סוגר...",
      unlockUnlocking: "פותח...",
      unlockBgUnreachable: "לא ניתן ליצור קשר עם שירות הרקע של התוסף.",
      unlockVaultNotEnabled: "נעילת כספת אינה מופעלת.",
      unlockAuthFailed: "האימות נכשל.",

      // Vault / WebAuthn / Background error messages
      errWebAuthnUnavailable: "WebAuthn אינו זמין בדפדפן זה.",
      errPrfUnsupported: "דפדפן זה אינו מדווח על תמיכה ב-WebAuthn PRF.",
      errPasskeyCancelled: "הגדרת מפתח הגישה בוטלה או פג תוקפה.",
      errFirefoxWebAuthn:
        "נדרש Firefox 150 ומעלה לפתיחה עם מפתח גישה בדפי תוספים. עדכנו את Firefox או השתמשו בסיסמה הראשית.",
      errBrowserBlocksWebAuthn:
        "דפדפן זה חוסם WebAuthn בדפי תוספים. הסיסמה הראשית ממשיכה להגן על הכספת.",
      errPrfNotSupportedAuth:
        "המאמת שלכם אינו תומך ב-WebAuthn PRF (מפתחות הצפנה). עדכנו את Windows 11 / הדפדפן או השתמשו במפתח אבטחה תומך PRF.",
      errVerificationCancelled: "האימות בוטל. נסו שוב.",
      errNoPrfKeyMaterial:
        "המאמת לא החזיר חומר מפתח WebAuthn PRF. ניתן להמשיך לפתוח באמצעות הסיסמה הראשית.",
      errBiometricCancelled: "הפתיחה הביומטרית / מפתח הגישה בוטלה.",
      errPasskeyDecryptFailed:
        "מפתח הגישה לא הצליח לפענח את הכספת. פתחו באמצעות הסיסמה הראשית.",
      errVaultLockedSave: "הכספת נעולה. פתחו אותה לפני שמירת הגדרות.",
      errCurrentPwIncorrect: "הסיסמה הראשית הנוכחית שגויה."
    }
  };

  let currentLang = detectDefaultLang();
  let currentTheme = "system";

  // Synchronously restore cached visual preferences to avoid flash on popup open
  try {
    if (typeof localStorage !== "undefined") {
      const cachedLang = localStorage.getItem("apo_lang");
      if (VALID_LANGS.includes(cachedLang)) currentLang = cachedLang;
      const cachedTheme = localStorage.getItem("apo_theme");
      if (VALID_THEMES.includes(cachedTheme)) currentTheme = cachedTheme;
    }
  } catch (_) {
    // Ignore storage access errors
  }

  function applyTheme(theme) {
    currentTheme = normalizeTheme(theme);
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.dataset.theme = currentTheme;
    }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("apo_theme", currentTheme);
      }
    } catch (_) {
      // Ignore
    }
    return currentTheme;
  }

  function applyLanguage(lang) {
    currentLang = normalizeLang(lang);
    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = currentLang;
      document.documentElement.dir = currentLang === "he" ? "rtl" : "ltr";
    }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("apo_lang", currentLang);
      }
    } catch (_) {
      // Ignore
    }
    return currentLang;
  }

  function t(key, vars) {
    const dict = TRANSLATIONS[currentLang] || TRANSLATIONS.en;
    let str = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : Object.prototype.hasOwnProperty.call(TRANSLATIONS.en, key)
        ? TRANSLATIONS.en[key]
        : key;
    if (vars && typeof vars === "object") {
      for (const k of Object.keys(vars)) {
        str = str.split(`{${k}}`).join(String(vars[k]));
      }
    }
    return str;
  }

  // Translate known error messages thrown by vault.js / background.js
  function translateError(rawMessage, fallbackKey) {
    if (!rawMessage) return fallbackKey ? t(fallbackKey) : "";
    const msg = String(rawMessage);
    if (currentLang === "en") return msg;

    const charMatch = msg.match(/^Invalid Base32 character:\s*"(.+)"$/);
    if (charMatch) {
      return t("statusInvalidBase32Char", { char: charMatch[1] });
    }

    const EXACT_MAP = {
      "Empty Base32 secret": "statusEmptyBase32",
      "Invalid Base32 secret": "statusInvalidBase32",
      "Incorrect Master Password.": "statusIncorrectMasterPw",
      "Please enter your Master Password.": "statusEnterMasterPw",
      "Enter your Master Password to disable Vault Lock.": "statusEnterPwToConfirm",
      "Current Master Password is incorrect.": "errCurrentPwIncorrect",
      "Master password must be at least 6 characters.": "statusPwMinLength",
      "New password must be at least 6 characters.": "statusNewPwMinLength",
      "Vault is locked. Unlock before saving settings.": "errVaultLockedSave",
      "Vault is locked.": "errVaultLockedSave",
      "Unlock the vault first.": "errVaultLockedSave",
      "Unlock the vault before adding a passkey.": "statusVaultMustBeUnlocked",
      "Vault Lock is not enabled.": "unlockVaultNotEnabled",
      "WebAuthn is not available in this browser.": "errWebAuthnUnavailable",
      "WebAuthn is not supported in this browser.": "errWebAuthnUnavailable",
      "This browser does not report WebAuthn PRF support.": "errPrfUnsupported",
      "Passkey setup was cancelled or timed out.": "errPasskeyCancelled",
      "Firefox 150+ is required for passkey unlock on extension pages. Update Firefox or use your Master Password.":
        "errFirefoxWebAuthn",
      "This browser blocks WebAuthn on extension pages. Your Master Password still protects your vault.":
        "errBrowserBlocksWebAuthn",
      "Your authenticator does not support WebAuthn PRF (encryption keys). Update Windows 11 / browser or use a PRF-capable security key.":
        "errPrfNotSupportedAuth",
      "Verification was cancelled. Please try again.": "errVerificationCancelled",
      "Your authenticator did not return WebAuthn PRF key material. Master Password unlock remains available.":
        "errNoPrfKeyMaterial",
      "Biometric / passkey unlock was cancelled.": "errBiometricCancelled",
      "Passkey could not decrypt this vault. Please unlock with your Master Password.":
        "errPasskeyDecryptFailed",
      "No QR code found in image": "statusQrNotFound",
      "Could not load image": "statusImageLoadFailed",
      "Invalid backup file format.": "statusBackupInvalidFile",
      "Incorrect backup password.": "statusBackupWrongPassword"
    };

    if (Object.prototype.hasOwnProperty.call(EXACT_MAP, msg)) {
      return t(EXACT_MAP[msg]);
    }
    return fallbackKey ? t(fallbackKey) : msg;
  }

  function setFormattedText(el, text) {
    const fragment = document.createDocumentFragment();
    const parts = String(text).split(/(<strong>[\s\S]*?<\/strong>)/g);
    for (const part of parts) {
      if (!part) continue;
      const match = part.match(/^<strong>([\s\S]*?)<\/strong>$/);
      if (match) {
        const strong = document.createElement("strong");
        strong.textContent = match[1];
        fragment.appendChild(strong);
      } else {
        fragment.appendChild(document.createTextNode(part));
      }
    }
    el.replaceChildren(fragment);
  }

  function applyDomTranslations(rootEl, vars) {
    const scope = rootEl || document;
    scope.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.getAttribute("data-i18n"), vars);
    });
    scope.querySelectorAll("[data-i18n-html]").forEach((el) => {
      setFormattedText(el, t(el.getAttribute("data-i18n-html"), vars));
    });
    scope.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-placeholder"), vars));
    });
    scope.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.getAttribute("data-i18n-title"), vars));
    });
    scope.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"), vars));
    });
  }

  // Apply cached theme and language immediately when script loads
  applyTheme(currentTheme);
  applyLanguage(currentLang);

  root.AppI18n = {
    VALID_LANGS,
    VALID_THEMES,
    normalizeLang,
    detectDefaultLang,
    normalizeTheme,
    getLanguage: () => currentLang,
    getTheme: () => currentTheme,
    applyLanguage,
    applyTheme,
    t,
    translateError,
    applyDomTranslations
  };
})(typeof self !== "undefined" ? self : window);
