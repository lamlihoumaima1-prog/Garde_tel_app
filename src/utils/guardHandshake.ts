/**
 * Real offline asymmetric handshake between Green (Phone Guard) and Blue (App Guard)
 * using Web Crypto API ECDSA (P-256 + SHA-256).
 *
 * - Green holds the PRIVATE key locally (never exported or shown).
 * - Blue / target apps ONLY store Green's PUBLIC key (SG1.<base64url>).
 * - Tokens (SGT1.<payload>.<signature>) expire quickly and are single-use (replay-protected).
 */

const PRIVATE_JWK_KEY = "sg_green_private_jwk";
const PUBLIC_RAW_KEY = "sg_green_public_b64";
const USED_JTIS_KEY = "sg_used_token_jtis";

export interface ActivationPayload {
  app: string;
  iat: number;
  exp: number;
  jti: string;
}

export interface VerifyResult {
  valid: boolean;
  payload?: ActivationPayload;
  reason?: "format" | "key" | "signature" | "expired" | "replay";
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(b64u: string): Uint8Array {
  const padded = b64u.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function randomNonce(): string {
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return bytesToBase64Url(arr);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function getOrCreateGreenKeyPair(): Promise<{
  publicKeyString: string;
  privateKey: CryptoKey;
}> {
  try {
    const savedPriv = localStorage.getItem(PRIVATE_JWK_KEY);
    const savedPub = localStorage.getItem(PUBLIC_RAW_KEY);
    if (savedPriv && savedPub) {
      const privateKey = await crypto.subtle.importKey(
        "jwk",
        JSON.parse(savedPriv) as JsonWebKey,
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign"]
      );
      return { publicKeyString: `SG1.${savedPub}`, privateKey };
    }
  } catch {}

  const pair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );

  const privJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const pubB64 = bytesToBase64Url(pubRaw);

  try {
    localStorage.setItem(PRIVATE_JWK_KEY, JSON.stringify(privJwk));
    localStorage.setItem(PUBLIC_RAW_KEY, pubB64);
  } catch {}

  return { publicKeyString: `SG1.${pubB64}`, privateKey: pair.privateKey };
}

export async function getGreenPublicKeyString(): Promise<string> {
  const { publicKeyString } = await getOrCreateGreenKeyPair();
  return publicKeyString;
}

export async function signActivationToken(
  appName: string,
  ttlSeconds = 60
): Promise<string> {
  const { privateKey } = await getOrCreateGreenKeyPair();
  const now = Date.now();
  const payload: ActivationPayload = {
    app: appName || "app",
    iat: now,
    exp: now + ttlSeconds * 1000,
    jti: randomNonce(),
  };

  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: "ECDSA", hash: "SHA-256" },
      privateKey,
      toArrayBuffer(payloadBytes)
    )
  );

  return `SGT1.${bytesToBase64Url(payloadBytes)}.${bytesToBase64Url(signature)}`;
}

function getUsedJtis(): string[] {
  try {
    const raw = localStorage.getItem(USED_JTIS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function markJtiUsed(jti: string): void {
  try {
    const list = getUsedJtis();
    list.push(jti);
    const trimmed = list.slice(-50);
    localStorage.setItem(USED_JTIS_KEY, JSON.stringify(trimmed));
  } catch {}
}

export async function verifyActivationToken(
  token: string,
  trustedPublicKeyString: string
): Promise<VerifyResult> {
  const trimmedToken = token.trim();
  const trimmedKey = trustedPublicKeyString.trim();

  if (!trimmedToken.startsWith("SGT1.")) {
    return { valid: false, reason: "format" };
  }
  if (!trimmedKey.startsWith("SG1.")) {
    return { valid: false, reason: "key" };
  }

  const parts = trimmedToken.split(".");
  if (parts.length !== 3) {
    return { valid: false, reason: "format" };
  }

  try {
    const payloadBytes = base64UrlToBytes(parts[1]);
    const sigBytes = base64UrlToBytes(parts[2]);
    const pubBytes = base64UrlToBytes(trimmedKey.slice(4));

    const publicKey = await crypto.subtle.importKey(
      "raw",
      toArrayBuffer(pubBytes),
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"]
    );

    const ok = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      publicKey,
      toArrayBuffer(sigBytes),
      toArrayBuffer(payloadBytes)
    );

    if (!ok) {
      return { valid: false, reason: "signature" };
    }

    const payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as ActivationPayload;
    if (!payload.exp || Date.now() > payload.exp) {
      return { valid: false, reason: "expired" };
    }
    if (!payload.jti || getUsedJtis().includes(payload.jti)) {
      return { valid: false, reason: "replay" };
    }

    markJtiUsed(payload.jti);
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: "signature" };
  }
}

export function extractIncomingTokenFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("sg_token");
    if (!token) return null;
    params.delete("sg_token");
    const nextSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
    window.history.replaceState({}, document.title, cleanUrl);
    return token;
  } catch {
    return null;
  }
}
