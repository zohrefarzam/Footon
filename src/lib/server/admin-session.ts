/**
 * The admin session: a cookie holding its expiry signed with HMAC-SHA256, keyed by `ADMIN_PASSWORD`
 * (so changing the password signs everyone out). Web Crypto only, so the proxy and route handlers share it.
 * shortcut: one shared password for every admin, replace with the backend's admin role once it has one.
 */
export const ADMIN_COOKIE = "lf_admin";
export const ADMIN_TTL_MS = 12 * 60 * 60 * 1000;

const enc = new TextEncoder();
const key = (secret: string) => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function signAdmin(secret: string, now = Date.now()) {
  const exp = String(now + ADMIN_TTL_MS);
  return `${exp}.${b64(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(`admin:${exp}`)))}`;
}

/** True only for an unexpired token signed with this secret. */
export async function verifyAdmin(token: string | undefined, secret: string | undefined, now = Date.now()) {
  if (!token || !secret) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !(Number(exp) > now)) return false;
  try {
    // subtle.verify compares in constant time
    return await crypto.subtle.verify("HMAC", await key(secret), unb64(sig), enc.encode(`admin:${exp}`));
  } catch {
    return false;
  }
}

/** Constant-time password check (both sides hashed first, so lengths don't leak). */
export async function passwordMatches(given: string, secret: string) {
  const [a, b] = await Promise.all([given, secret].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
