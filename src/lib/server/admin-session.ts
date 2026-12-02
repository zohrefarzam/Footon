import { cookies } from "next/headers";

import { ADMIN_COOKIE } from "./admin-cookie";
import { backend } from "./session";

/**
 * The admin session: the backend admin service's JWT (`/api/admin/auth/login`) in an httpOnly cookie
 * that expires with the token. The browser never reads it; `/api/admin/*` adds it as a Bearer header.
 */
export { ADMIN_COOKIE };

export type AdminMe = { id: string; username: string; permissions: string[]; mustChangePassword: boolean };

/** A call to the admin service, e.g. `adminBackend("me", token)`. */
export function adminBackend(path: string, token: string | undefined, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  return backend(`admin/${path}`, { ...init, headers });
}

/** The `exp` claim of a JWT in ms, or null when it has none. The signature is the backend's business. */
function jwtExpiry(token: string): number | null {
  try {
    const part = token.split(".")[1];
    const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof json.exp === "number" ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

/** A UTC timestamp, also when the backend leaves off the zone ("2026-12-02T20:00:00" means UTC, not local). */
function parseUtc(s: string): number {
  return Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(s) ? s : `${s}Z`);
}

const FALLBACK_S = 60 * 60;

/**
 * How long the cookie lives, in seconds: the token's own `exp` first, then `expiresAtUtc` read as UTC,
 * else an hour. Never zero or negative, so a clock or format quirk can't drop the cookie at once;
 * an expired token is still refused by the backend, which sends the admin back to the login.
 */
export function cookieMaxAge(token: string, expiresAtUtc: string | undefined, now = Date.now()): number {
  const at = jwtExpiry(token) ?? (expiresAtUtc ? parseUtc(expiresAtUtc) : NaN);
  const s = Math.floor((at - now) / 1000);
  return Number.isFinite(s) && s > 60 ? s : FALLBACK_S;
}

export type AdminCheck = { state: "ok"; me: AdminMe } | { state: "signed-out" } | { state: "unreachable" };

/**
 * Who is signed in, for server components. Signed out = no cookie, or the backend refused the token;
 * unreachable = the backend didn't answer (or failed), which is not a reason to send anyone to the login.
 */
export async function checkAdmin(): Promise<AdminCheck> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return { state: "signed-out" };
  const res = await adminBackend("me", token).catch((e: unknown) => {
    console.warn("[admin] /me did not answer:", e instanceof Error ? e.message : e);
    return null;
  });
  if (!res) return { state: "unreachable" };
  if (res.status === 401 || res.status === 403) {
    console.warn(`[admin] /me refused the token (${res.status}); signing in again`);
    return { state: "signed-out" };
  }
  if (!res.ok) {
    console.warn(`[admin] /me failed with ${res.status}`);
    return { state: "unreachable" };
  }
  const me = (await res.json().catch(() => null)) as AdminMe | null;
  if (!me?.username) {
    console.warn("[admin] /me answered without an admin");
    return { state: "unreachable" };
  }
  return { state: "ok", me };
}
