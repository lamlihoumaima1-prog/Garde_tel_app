/**
 * Real WebAuthn / Passkey platform biometric helper (Fingerprint / Face ID).
 * Credentials remain strictly inside the device's Secure Enclave / Keystore.
 * Only the opaque credential ID is saved locally so the browser can request verification.
 */

const BIO_ENABLED_KEY = "guard_biometric_enabled";
const BIO_CRED_ID_KEY = "guard_biometric_cred_id";

export type BiometricResult =
  | { ok: true }
  | { ok: false; reason: "unsupported" | "not_registered" | "blocked" | "cancelled" | "error" };

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(b64u: string): Uint8Array {
  const padded = b64u.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64u.length / 4) * 4, "=");
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function isBiometricSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.credentials) &&
    typeof navigator.credentials.create === "function" &&
    typeof navigator.credentials.get === "function"
  );
}

export function isBiometricEnabled(): boolean {
  try {
    return (
      localStorage.getItem(BIO_ENABLED_KEY) === "true" &&
      Boolean(localStorage.getItem(BIO_CRED_ID_KEY))
    );
  } catch {
    return false;
  }
}

export function disableBiometric(): void {
  try {
    localStorage.removeItem(BIO_ENABLED_KEY);
    localStorage.removeItem(BIO_CRED_ID_KEY);
  } catch {}
}

function classifyError(err: unknown): "blocked" | "cancelled" | "error" {
  if (err && typeof err === "object") {
    const e = err as { name?: string; message?: string };
    const msg = (e.message || "").toLowerCase();
    if (
      e.name === "SecurityError" ||
      msg.includes("permissions policy") ||
      msg.includes("feature is not enabled") ||
      msg.includes("not allowed in this document")
    ) {
      return "blocked";
    }
    if (e.name === "NotAllowedError" || e.name === "AbortError") {
      return "cancelled";
    }
  }
  return "error";
}

export async function registerBiometricCredential(displayName: string): Promise<BiometricResult> {
  if (!isBiometricSupported()) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    if (!available) {
      return { ok: false, reason: "unsupported" };
    }

    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));
    const safeName = displayName.trim() || "User";

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge: challenge as BufferSource,
        rp: { name: "Smart Guard" },
        user: {
          id: userId as BufferSource,
          name: safeName,
          displayName: safeName,
        },
        pubKeyCredParams: [
          { type: "public-key", alg: -7 },
          { type: "public-key", alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: "platform",
          userVerification: "required",
          residentKey: "preferred",
        },
        timeout: 60000,
        attestation: "none",
      },
    })) as PublicKeyCredential | null;

    if (!credential) {
      return { ok: false, reason: "cancelled" };
    }

    const credId = bytesToBase64Url(new Uint8Array(credential.rawId));
    localStorage.setItem(BIO_CRED_ID_KEY, credId);
    localStorage.setItem(BIO_ENABLED_KEY, "true");
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: classifyError(err) };
  }
}

export async function verifyBiometricUnlock(): Promise<BiometricResult> {
  if (!isBiometricSupported()) {
    return { ok: false, reason: "unsupported" };
  }
  let storedId = "";
  try {
    storedId = localStorage.getItem(BIO_CRED_ID_KEY) || "";
  } catch {
    return { ok: false, reason: "not_registered" };
  }
  if (!storedId) {
    return { ok: false, reason: "not_registered" };
  }

  try {
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const credBytes = base64UrlToBytes(storedId);

    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: challenge as BufferSource,
        allowCredentials: [
          {
            type: "public-key",
            id: credBytes as BufferSource,
          },
        ],
        userVerification: "required",
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, reason: "cancelled" };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: classifyError(err) };
  }
}
