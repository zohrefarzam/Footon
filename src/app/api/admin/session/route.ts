import { cookies } from "next/headers";

import { ADMIN_COOKIE, ADMIN_TTL_MS, passwordMatches, signAdmin } from "@/lib/server/admin-session";

/** Admin sign-in: `ADMIN_USERNAME` + `ADMIN_PASSWORD` from the env buy a signed httpOnly cookie. */
export async function POST(req: Request) {
  const user = process.env.ADMIN_USERNAME;
  const secret = process.env.ADMIN_PASSWORD;
  if (!user || !secret) return Response.json({ error: "off" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { username?: unknown; password?: unknown } | null;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  // both checks always run, so a wrong username takes as long as a wrong password
  const [userOk, passOk] = await Promise.all([passwordMatches(text(body?.username).trim(), user), passwordMatches(text(body?.password), secret)]);
  if (!userOk || !passOk) {
    // shortcut: a flat delay instead of a real rate limit, add one if the panel is ever public
    await new Promise((r) => setTimeout(r, 800));
    return Response.json({ error: "wrong" }, { status: 401 });
  }
  (await cookies()).set(ADMIN_COOKIE, await signAdmin(secret), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_TTL_MS / 1000,
  });
  return new Response(null, { status: 204 });
}

export async function DELETE() {
  (await cookies()).delete(ADMIN_COOKIE);
  return new Response(null, { status: 204 });
}
