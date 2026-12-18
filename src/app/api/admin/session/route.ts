import { cookies } from "next/headers";

import { ADMIN_COOKIE, adminBackend, cookieMaxAge } from "@/lib/server/admin-session";

type Login = { token: string; mustChangePassword: boolean; expiresAtUtc: string };

/** Admin sign-in: the backend checks username + password; its token goes into the httpOnly `lf_admin` cookie. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const res = await adminBackend("auth/login", undefined, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: text(body?.username).trim(), password: text(body?.password) }),
  }).catch(() => null);
  if (!res || res.status >= 500) return Response.json({ error: "offline" }, { status: 502 });
  if (!res.ok) return Response.json({ error: "wrong" }, { status: 401 });

  const login = (await res.json().catch(() => null)) as Login | null;
  if (!login?.token) return Response.json({ error: "offline" }, { status: 502 });
  (await cookies()).set(ADMIN_COOKIE, login.token, {
    httpOnly: true,
    // lax, not strict: opening the panel from a link in another app (Telegram, mail) must still carry it
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: cookieMaxAge(login.token, login.expiresAtUtc),
  });
  return Response.json({ mustChangePassword: login.mustChangePassword });
}

/** Sign out: drop the cookie, and tell the backend (best effort, at most 3 s, so a slow backend can't hold the button). */
export async function DELETE() {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  jar.delete(ADMIN_COOKIE);
  if (token) await adminBackend("auth/logout", token, { method: "POST", signal: AbortSignal.timeout(3000) }).catch(() => null);
  return new Response(null, { status: 204 });
}
