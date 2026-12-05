import { cookies } from "next/headers";

const BACKEND = process.env.BACKEND_URL ?? "https://api.rayenx.ir";

export const ACCESS = "lf_access";
export const REFRESH = "lf_refresh";
/** When the access token runs out (ms since epoch), so we can refresh a little before it does. */
export const ACCESS_EXP = "lf_access_exp";

/** Refresh this long before the access token expires (sliding session). */
const EARLY_MS = 60_000;
/**
 * The backend rotates refresh tokens: the first call with one wins, any later one is refused.
 * Parallel requests carrying the same (old) cookie share one exchange and its result for this long.
 */
const GRACE_MS = 30_000;

export type Tokens = {
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
};

type CookieOptions = { httpOnly: boolean; sameSite: "lax"; secure: boolean; path: string; expires: Date };

/** The part of a cookie store we need: `cookies()` in a route handler, or the proxy's request/response pair. */
export type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: CookieOptions): void;
  delete(name: string): void;
};

/** A call to one backend service, e.g. `backend("identity/auth/refresh")`. */
export function backend(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  headers.set("accept-language", "fa-IR"); // the app is Persian only, so the backend's messages come back in Persian
  return fetch(`${BACKEND}/api/${path}`, { ...init, headers, cache: "no-store" });
}

/** The backend's `...AtUtc` dates sometimes come without a zone; they are UTC either way. */
export function parseUtc(value: string | undefined): number {
  if (!value) return NaN;
  return Date.parse(/(Z|[+-]\d\d:?\d\d)$/i.test(value) ? value : `${value}Z`);
}

/** Tokens live in httpOnly cookies: the browser never reads them. */
export function writeSession(jar: CookieJar, t: Tokens, now = Date.now()) {
  const base = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;
  const accessAt = parseUtc(t.accessTokenExpiresAtUtc);
  const refreshAt = parseUtc(t.refreshTokenExpiresAtUtc);
  // a junk date still gives a usable cookie: the backend's own 401 then decides
  const access = new Date(Number.isFinite(accessAt) ? accessAt : now + 5 * 60_000);
  const refresh = new Date(Number.isFinite(refreshAt) ? refreshAt : now + 30 * 86_400_000);
  jar.set(ACCESS, t.accessToken, { ...base, expires: access });
  jar.set(ACCESS_EXP, String(access.getTime()), { ...base, expires: access });
  jar.set(REFRESH, t.refreshToken, { ...base, expires: refresh });
}

export function clearSessionIn(jar: CookieJar) {
  jar.delete(ACCESS);
  jar.delete(ACCESS_EXP);
  jar.delete(REFRESH);
}

export async function setSession(t: Tokens) {
  writeSession(await cookies(), t);
}

export async function clearSession() {
  clearSessionIn(await cookies());
}

type Exchange = Tokens | "rejected" | "unavailable";

// on globalThis so the proxy and the route handlers share it when they run in one process
const g = globalThis as { __lfRefresh?: Map<string, { at: number; result: Promise<Exchange> }> };
const exchanges = (g.__lfRefresh ??= new Map());

/** One exchange per refresh token: concurrent and slightly late callers get the same new tokens. */
function exchange(refreshToken: string, now = Date.now()): Promise<Exchange> {
  for (const [key, entry] of exchanges) if (now - entry.at > GRACE_MS) exchanges.delete(key);
  const hit = exchanges.get(refreshToken);
  if (hit) return hit.result;

  const result = (async (): Promise<Exchange> => {
    const res = await backend("identity/auth/refresh", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);
    if (res?.ok) return (await res.json()) as Tokens;
    // only a clear "no" ends the session; a network blip or a 5xx keeps it for the next try
    return res && res.status >= 400 && res.status < 500 ? "rejected" : "unavailable";
  })();
  exchanges.set(refreshToken, { at: now, result });
  // don't keep a failure around: the next request may try again
  result.then((r) => r === "unavailable" && exchanges.delete(refreshToken));
  return result;
}

/**
 * Swaps the refresh cookie for new tokens (and a new refresh expiry: the session slides while the player is active).
 * Returns the new access token, or null; signs out only when the backend refuses the refresh token.
 */
export async function refreshIn(jar: CookieJar): Promise<string | null> {
  const refreshToken = jar.get(REFRESH)?.value;
  if (!refreshToken) return null;
  const result = await exchange(refreshToken);
  if (result === "rejected") {
    clearSessionIn(jar);
    return null;
  }
  if (result === "unavailable") return null;
  writeSession(jar, result);
  return result.accessToken;
}

/** The access token to send now, refreshed first when it's gone or about to run out. */
export async function accessTokenIn(jar: CookieJar, now = Date.now()): Promise<string | null> {
  const access = jar.get(ACCESS)?.value;
  const exp = Number(jar.get(ACCESS_EXP)?.value);
  if (access && Number.isFinite(exp) && exp - now > EARLY_MS) return access;
  // refresh failed for a moment: an unexpired token still works
  return (await refreshIn(jar)) ?? (access && !(exp <= now) ? access : null);
}

/** Needs a session (the refresh cookie) and its access token is gone or close to running out. */
export function needsRefresh(jar: Pick<CookieJar, "get">, now = Date.now()): boolean {
  if (!jar.get(REFRESH)) return false;
  const exp = Number(jar.get(ACCESS_EXP)?.value);
  return !jar.get(ACCESS) || !Number.isFinite(exp) || exp - now <= EARLY_MS;
}

export async function accessToken() {
  return accessTokenIn(await cookies());
}

export async function refreshSession() {
  return refreshIn(await cookies());
}

/** For tests. */
export function resetRefreshCache() {
  exchanges.clear();
}
