# Privacy Policy — Auto Prefix OTP

**Effective Date:** November 25, 2026

## 1. Data Collection & Storage
**Auto Prefix OTP** does **not** collect, transmit, store, or share any personal information, browsing history, or authentication credentials on any external server.

All configuration data you enter into the extension — including your **ID Number**, **MailHuji Address**, **Password/PIN Prefix**, and **TOTP Secret (Base32)** — is stored exclusively on your local device using your browser's built-in `storage.local` API.

## 2. Optional Local Vault Encryption & Biometric Unlock
You can optionally enable **Vault Lock** in the extension's settings:
- **AES-256-GCM Encryption:** Your ID number, MailHuji address, PIN prefix, and TOTP secret are encrypted locally using a random 256-bit vault key (DEK) and AES-256-GCM before being written to `storage.local`. Plain-text credential keys are immediately deleted from local storage.
- **Master Password Key Wrapping:** The vault key is wrapped using **PBKDF2-SHA256** (600,000 iterations + random salt). Your Master Password is never stored.
- **Optional WebAuthn PRF (Windows Hello / Touch ID / Face ID / Security Keys):** You may optionally enroll a local device passkey to unwrap the vault key using WebAuthn PRF + **HKDF-SHA256**. No biometric data is ever accessed by or exposed to the extension. *(On Firefox 150+, the extension uses the existing `idp.cc.huji.ac.il` host permission as a local WebAuthn Relying Party identifier; zero network requests are ever made by the extension.)*
- **RAM-Only Session:** While unlocked, the active vault key resides only in ephemeral browser session storage (`storage.session`) and is cleared automatically on manual lock, auto-lock timeout, or browser close.

## 3. How Your Data Is Used
- **Local TOTP Calculation:** Your Base32 secret is used strictly inside the extension's background worker via the standard Web Crypto API (`crypto.subtle`) to compute RFC 6238 Time-Based One-Time Passwords (TOTP).
- **Form Auto-Fill:** When you visit the matching login page (`https://idp.cc.huji.ac.il/simplesaml/module.php/hujicc/*`) and the vault is unlocked, the background worker sends only your ID and the current ephemeral `Prefix + 6-digit OTP` to the login page's content script (your raw TOTP secret is never exposed to the page).

## 4. Third-Party Sharing & Analytics
- No analytics, telemetry, tracking scripts, or remote code are included in this extension.
- Zero network requests are made by this extension. External links (HUJI setup tutorial, GitHub repository, and Ko-fi support page) are opened only if you explicitly click them.

## 5. Data Deletion
You can delete your stored credentials or reset an encrypted vault at any time from the extension's popup/options page or by uninstalling the extension.
