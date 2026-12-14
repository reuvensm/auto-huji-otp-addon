(function (root) {
  "use strict";

  const isBrowserNamespace = typeof browser !== "undefined";
  const extAPI = isBrowserNamespace ? browser : chrome;
  const PBKDF2_ITERATIONS = 600000;
  const HKDF_INFO = new TextEncoder().encode("auto-prefix-otp-prf-kek-v1");
  const HKDF_SALT = new Uint8Array(32); // Zero salt per RFC 5869 when input key material (PRF output) is already uniformly random

  // In-memory fallback if storage.session is unavailable (e.g. Firefox MV2 persistent background)
  const memorySessionStore = Object.create(null);

  function callStorageArea(area, method, arg) {
    if (isBrowserNamespace) {
      return Promise.resolve(area[method](arg));
    }
    return new Promise((resolve, reject) => {
      try {
        area[method](arg, (res) => {
          const err = extAPI.runtime && extAPI.runtime.lastError;
          if (err) reject(new Error(err.message));
          else resolve(res);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  async function storageLocalGet(defaults) {
    const res = await callStorageArea(extAPI.storage.local, "get", defaults);
    return res || (typeof defaults === "object" && defaults !== null ? { ...defaults } : {});
  }

  async function storageLocalSet(items) {
    await callStorageArea(extAPI.storage.local, "set", items);
  }

  async function storageLocalRemove(keys) {
    await callStorageArea(extAPI.storage.local, "remove", keys);
  }

  async function storageSessionGet(defaults) {
    if (extAPI.storage && extAPI.storage.session) {
      try {
        const res = await callStorageArea(extAPI.storage.session, "get", defaults);
        return res || (typeof defaults === "object" && defaults !== null ? { ...defaults } : {});
      } catch (_) {
        // Fall through to memory store
      }
    }
    const out = {};
    if (defaults && typeof defaults === "object" && !Array.isArray(defaults)) {
      for (const k of Object.keys(defaults)) {
        out[k] = k in memorySessionStore ? memorySessionStore[k] : defaults[k];
      }
    }
    return out;
  }

  async function storageSessionSet(items) {
    if (extAPI.storage && extAPI.storage.session) {
      try {
        await callStorageArea(extAPI.storage.session, "set", items);
        return;
      } catch (_) {
        // Fall through to memory store
      }
    }
    Object.assign(memorySessionStore, items);
  }

  async function storageSessionRemove(keys) {
    if (extAPI.storage && extAPI.storage.session) {
      try {
        await callStorageArea(extAPI.storage.session, "remove", keys);
        return;
      } catch (_) {
        // Fall through to memory store
      }
    }
    const keyList = Array.isArray(keys) ? keys : [keys];
    for (const k of keyList) {
      delete memorySessionStore[k];
    }
  }

  function sendMessage(message) {
    if (isBrowserNamespace) {
      return Promise.resolve(extAPI.runtime.sendMessage(message));
    }
    return new Promise((resolve, reject) => {
      try {
        extAPI.runtime.sendMessage(message, (response) => {
          const err = extAPI.runtime && extAPI.runtime.lastError;
          if (err) reject(new Error(err.message));
          else resolve(response);
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  // Encoding helpers
  function bytesToBase64(bytes) {
    const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let binary = "";
    for (let i = 0; i < arr.length; i++) {
      binary += String.fromCharCode(arr[i]);
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function randomBytes(length) {
    const buf = new Uint8Array(length);
    crypto.getRandomValues(buf);
    return buf;
  }

  // Extract Base32 secret from raw key or otpauth:// URI
  function extractSecretFromPayload(raw) {
    if (!raw) return "";
    const trimmed = raw.trim();

    const secretParamMatch = trimmed.match(/[?&]secret=([^&#\s]+)/i);
    if (secretParamMatch && secretParamMatch[1]) {
      try {
        return decodeURIComponent(secretParamMatch[1]).toUpperCase().replace(/\s+/g, "");
      } catch (_) {
        return secretParamMatch[1].toUpperCase().replace(/\s+/g, "");
      }
    }

    if (/^otpauth:\/\//i.test(trimmed)) {
      try {
        const url = new URL(trimmed);
        const sec = url.searchParams.get("secret") || url.searchParams.get("SECRET");
        if (sec) return sec.toUpperCase().replace(/\s+/g, "");
      } catch (_) {
        // Fall through
      }
    }

    return trimmed.toUpperCase().replace(/\s+/g, "");
  }

  // Decode Base32 secret string into a byte array
  function base32ToBytes(base32) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const extracted = extractSecretFromPayload(base32);
    const clean = extracted.replace(/=+$/, "");
    if (!clean) throw new Error("Empty Base32 secret");
    let bits = "";
    for (const char of clean) {
      const val = alphabet.indexOf(char);
      if (val === -1) throw new Error(`Invalid Base32 character: "${char}"`);
      bits += val.toString(2).padStart(5, "0");
    }
    const bytes = new Uint8Array(Math.floor(bits.length / 8));
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    }
    return bytes;
  }

  // Compute RFC 6238 TOTP using native Web Crypto API
  async function generateTOTP(secret, counterOverride) {
    const keyBytes = base32ToBytes(secret);
    const counter =
      typeof counterOverride === "number"
        ? counterOverride
        : Math.floor(Math.floor(Date.now() / 1000) / 30);

    const counterBuffer = new ArrayBuffer(8);
    const view = new DataView(counterBuffer);
    view.setUint32(4, counter, false);

    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      keyBytes,
      { name: "HMAC", hash: "SHA-1" },
      false,
      ["sign"]
    );

    const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, counterBuffer));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code =
      (((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff)) %
      1000000;

    return code.toString().padStart(6, "0");
  }

  // Envelope encryption primitives
  async function generateDEK() {
    return crypto.subtle.generateKey(
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }

  async function exportDEKBase64(dek) {
    const raw = await crypto.subtle.exportKey("raw", dek);
    return bytesToBase64(new Uint8Array(raw));
  }

  async function importDEKBase64(dekB64) {
    const raw = base64ToBytes(dekB64);
    if (raw.length !== 32) {
      throw new Error("Invalid vault key length");
    }
    return crypto.subtle.importKey(
      "raw",
      raw,
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptJsonWithDEK(dek, obj) {
    const iv = randomBytes(12);
    const plaintext = new TextEncoder().encode(JSON.stringify(obj));
    const ciphertext = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      dek,
      plaintext
    );
    return {
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext))
    };
  }

  async function decryptJsonWithDEK(dek, encryptedBlob) {
    const iv = base64ToBytes(encryptedBlob.iv);
    const ciphertext = base64ToBytes(encryptedBlob.ciphertext);
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      dek,
      ciphertext
    );
    return JSON.parse(new TextDecoder().decode(plaintext));
  }

  async function derivePasswordKEK(password, saltBytes, iterations = PBKDF2_ITERATIONS) {
    const baseKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: saltBytes,
        iterations,
        hash: "SHA-256"
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function derivePrfKEK(prfOutputBytes) {
    const baseKey = await crypto.subtle.importKey(
      "raw",
      prfOutputBytes,
      "HKDF",
      false,
      ["deriveKey"]
    );
    return crypto.subtle.deriveKey(
      {
        name: "HKDF",
        hash: "SHA-256",
        salt: HKDF_SALT,
        info: HKDF_INFO
      },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function wrapDEK(dek, kek) {
    const rawDek = new Uint8Array(await crypto.subtle.exportKey("raw", dek));
    const iv = randomBytes(12);
    const wrapped = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      kek,
      rawDek
    );
    return {
      iv: bytesToBase64(iv),
      wrappedDek: bytesToBase64(new Uint8Array(wrapped))
    };
  }

  async function unwrapDEK(slot, kek) {
    const iv = base64ToBytes(slot.iv);
    const wrapped = base64ToBytes(slot.wrappedDek);
    const rawDek = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      kek,
      wrapped
    );
    return crypto.subtle.importKey(
      "raw",
      rawDek,
      { name: "AES-GCM", length: 256 },
      true,
      ["encrypt", "decrypt"]
    );
  }

  async function createPasswordSlot(dek, password) {
    const salt = randomBytes(16);
    const kek = await derivePasswordKEK(password, salt, PBKDF2_ITERATIONS);
    const { iv, wrappedDek } = await wrapDEK(dek, kek);
    return {
      kdf: "PBKDF2-SHA256",
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv,
      wrappedDek
    };
  }

  async function unwrapWithPassword(passwordSlot, password) {
    const salt = base64ToBytes(passwordSlot.salt);
    const iterations = passwordSlot.iterations || PBKDF2_ITERATIONS;
    const kek = await derivePasswordKEK(password, salt, iterations);
    return unwrapDEK(passwordSlot, kek);
  }

  const FIREFOX_WEBAUTHN_RP_ID = "idp.cc.huji.ac.il";

  function getExtensionRpId() {
    if (typeof location !== "undefined" && location.protocol === "moz-extension:") {
      return FIREFOX_WEBAUTHN_RP_ID;
    }
    return undefined;
  }

  // WebAuthn PRF helpers (runs in window context: options.html or unlock.html)
  function isWebAuthnAvailable() {
    return (
      typeof navigator !== "undefined" &&
      !!navigator.credentials &&
      typeof navigator.credentials.create === "function" &&
      typeof navigator.credentials.get === "function" &&
      typeof PublicKeyCredential !== "undefined"
    );
  }

  async function checkPrfSupport() {
    if (!isWebAuthnAvailable()) {
      return { supported: false, reason: "WebAuthn is not available in this browser." };
    }
    if (typeof PublicKeyCredential.getClientCapabilities === "function") {
      try {
        const caps = await PublicKeyCredential.getClientCapabilities();
        if (caps && "extension:prf" in caps) {
          return {
            supported: Boolean(caps["extension:prf"]),
            reason: caps["extension:prf"]
              ? ""
              : "This browser does not report WebAuthn PRF support."
          };
        }
      } catch (_) {
        // Fall back to unknown
      }
    }
    return { supported: "unknown", reason: "" };
  }

  function extractPrfFirstBytes(credential) {
    if (!credential || typeof credential.getClientExtensionResults !== "function") {
      return null;
    }
    const extResults = credential.getClientExtensionResults();
    const prf = extResults && extResults.prf;
    if (!prf || !prf.results || !prf.results.first) {
      return null;
    }
    const first = prf.results.first;
    if (first instanceof ArrayBuffer) {
      return new Uint8Array(first);
    }
    if (ArrayBuffer.isView(first)) {
      return new Uint8Array(first.buffer, first.byteOffset, first.byteLength);
    }
    return null;
  }

  async function enrollPasskeyPrf(dek) {
    if (!isWebAuthnAvailable()) {
      throw new Error("WebAuthn is not supported in this browser.");
    }

    const challenge = randomBytes(32);
    const userId = randomBytes(16);
    const prfSalt = randomBytes(32);
    const rpId = getExtensionRpId();
    const rpObj = rpId ? { name: "Auto Prefix OTP", id: rpId } : { name: "Auto Prefix OTP" };

    let credential;
    try {
      credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: rpObj,
          user: {
            id: userId,
            name: "auto-prefix-otp-vault",
            displayName: "Auto Prefix OTP Vault"
          },
          pubKeyCredParams: [
            { type: "public-key", alg: -7 },   // ES256
            { type: "public-key", alg: -257 }  // RS256
          ],
          authenticatorSelection: {
            userVerification: "required",
            residentKey: "preferred"
          },
          timeout: 60000,
          extensions: {
            prf: {
              eval: {
                first: prfSalt
              }
            }
          }
        }
      });
    } catch (err) {
      if (err && err.name === "NotAllowedError") {
        throw new Error("Passkey setup was cancelled or timed out.");
      }
      if (err && err.name === "SecurityError") {
        throw new Error(
          rpId
            ? "Firefox 150+ is required for passkey unlock on extension pages. Update Firefox or use your Master Password."
            : "This browser blocks WebAuthn on extension pages. Your Master Password still protects your vault."
        );
      }
      throw new Error(err && err.message ? err.message : "Could not create passkey.");
    }

    if (!credential || !credential.rawId) {
      throw new Error("No passkey credential returned by authenticator.");
    }

    const extResults =
      typeof credential.getClientExtensionResults === "function"
        ? credential.getClientExtensionResults()
        : {};
    const prfInfo = extResults && extResults.prf;

    let prfSecret = extractPrfFirstBytes(credential);

    if (!prfSecret) {
      if (prfInfo && prfInfo.enabled === false) {
        throw new Error(
          "Your authenticator does not support WebAuthn PRF (encryption keys). Update Windows 11 / browser or use a PRF-capable security key."
        );
      }

      // Some authenticators report prf.enabled=true on create() and only evaluate PRF on get()
      let assertion;
      try {
        const getPublicKey = {
          challenge: randomBytes(32),
          allowCredentials: [
            {
              id: credential.rawId,
              type: "public-key"
            }
          ],
          userVerification: "required",
          timeout: 60000,
          extensions: {
            prf: {
              eval: {
                first: prfSalt
              }
            }
          }
        };
        if (rpId) getPublicKey.rpId = rpId;
        assertion = await navigator.credentials.get({ publicKey: getPublicKey });
      } catch (err) {
        if (err && err.name === "NotAllowedError") {
          throw new Error("Verification was cancelled. Please try again.");
        }
        throw new Error(err && err.message ? err.message : "Passkey verification failed.");
      }

      prfSecret = extractPrfFirstBytes(assertion);
    }

    if (!prfSecret || prfSecret.length < 16) {
      throw new Error(
        "Your authenticator did not return WebAuthn PRF key material. Master Password unlock remains available."
      );
    }

    const prfKek = await derivePrfKEK(prfSecret);
    const { iv, wrappedDek } = await wrapDEK(dek, prfKek);

    const slot = {
      credentialId: bytesToBase64(new Uint8Array(credential.rawId)),
      prfSalt: bytesToBase64(prfSalt),
      iv,
      wrappedDek,
      createdAt: Date.now()
    };
    if (rpId) slot.rpId = rpId;
    return slot;
  }

  async function unlockWithPasskeyPrf(passkeySlot) {
    if (!isWebAuthnAvailable()) {
      throw new Error("WebAuthn is not supported in this browser.");
    }
    if (!passkeySlot || !passkeySlot.credentialId || !passkeySlot.prfSalt) {
      throw new Error("No passkey is configured for this vault.");
    }

    const credentialIdBytes = base64ToBytes(passkeySlot.credentialId);
    const prfSaltBytes = base64ToBytes(passkeySlot.prfSalt);
    const rpId = passkeySlot.rpId || getExtensionRpId();

    let assertion;
    try {
      const getPublicKey = {
        challenge: randomBytes(32),
        allowCredentials: [
          {
            id: credentialIdBytes,
            type: "public-key"
          }
        ],
        userVerification: "required",
        timeout: 60000,
        extensions: {
          prf: {
            eval: {
              first: prfSaltBytes
            }
          }
        }
      };
      if (rpId) getPublicKey.rpId = rpId;
      assertion = await navigator.credentials.get({ publicKey: getPublicKey });
    } catch (err) {
      if (err && err.name === "NotAllowedError") {
        throw new Error("Biometric / passkey unlock was cancelled.");
      }
      if (err && err.name === "SecurityError") {
        throw new Error(
          rpId
            ? "Firefox 150+ is required for passkey unlock. Unlock with your Master Password."
            : "WebAuthn is blocked on this extension origin. Unlock with your Master Password."
        );
      }
      throw new Error(err && err.message ? err.message : "Passkey unlock failed.");
    }

    const prfSecret = extractPrfFirstBytes(assertion);
    if (!prfSecret || prfSecret.length < 16) {
      throw new Error("Authenticator did not return PRF key material. Unlock with your Master Password.");
    }

    const prfKek = await derivePrfKEK(prfSecret);
    try {
      return await unwrapDEK(passkeySlot, prfKek);
    } catch (_) {
      throw new Error("Passkey could not decrypt this vault. Please unlock with your Master Password.");
    }
  }

  // Export / Import backup encryption helpers (PBKDF2-SHA256 + AES-256-GCM)
  async function encryptBackupPayload(payloadObj, password) {
    const salt = randomBytes(16);
    const kek = await derivePasswordKEK(password, salt, PBKDF2_ITERATIONS);
    const { iv, ciphertext } = await encryptJsonWithDEK(kek, payloadObj);
    return {
      app: "auto-prefix-otp",
      formatVersion: 1,
      encrypted: true,
      exportedAt: new Date().toISOString(),
      kdf: "PBKDF2-SHA256",
      iterations: PBKDF2_ITERATIONS,
      salt: bytesToBase64(salt),
      iv,
      ciphertext
    };
  }

  async function decryptBackupPayload(backupObj, password) {
    if (!backupObj || !backupObj.salt || !backupObj.iv || !backupObj.ciphertext) {
      throw new Error("Invalid backup file format.");
    }
    const salt = base64ToBytes(backupObj.salt);
    const iterations =
      typeof backupObj.iterations === "number" && backupObj.iterations >= 100000
        ? backupObj.iterations
        : PBKDF2_ITERATIONS;
    const kek = await derivePasswordKEK(password, salt, iterations);
    try {
      return await decryptJsonWithDEK(kek, {
        iv: backupObj.iv,
        ciphertext: backupObj.ciphertext
      });
    } catch (_) {
      throw new Error("Incorrect backup password.");
    }
  }

  root.VaultCrypto = {
    isBrowserNamespace,
    extAPI,
    PBKDF2_ITERATIONS,
    storageLocalGet,
    storageLocalSet,
    storageLocalRemove,
    storageSessionGet,
    storageSessionSet,
    storageSessionRemove,
    sendMessage,
    bytesToBase64,
    base64ToBytes,
    randomBytes,
    extractSecretFromPayload,
    base32ToBytes,
    generateTOTP,
    generateDEK,
    exportDEKBase64,
    importDEKBase64,
    encryptJsonWithDEK,
    decryptJsonWithDEK,
    derivePasswordKEK,
    derivePrfKEK,
    wrapDEK,
    unwrapDEK,
    createPasswordSlot,
    unwrapWithPassword,
    isWebAuthnAvailable,
    checkPrfSupport,
    enrollPasskeyPrf,
    unlockWithPasskeyPrf,
    encryptBackupPayload,
    decryptBackupPayload
  };
})(typeof self !== "undefined" ? self : window);
