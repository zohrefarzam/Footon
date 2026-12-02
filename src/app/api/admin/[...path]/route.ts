import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

import { ADMIN_COOKIE, adminBackend } from "@/lib/server/admin-session";

/**
 * Same-origin door to the admin service (`/api/admin/teams` → `api.rayenx.ir/api/admin/teams`) with the
 * admin's token from the cookie. More specific than `/api/[...path]`, so a player token never goes here.
 * The admin token has no refresh: a 401 means sign in again.
 */
async function handle(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return new Response(null, { status: 401 });
  const { path } = await params;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const headers: Record<string, string> = {};
  const type = req.headers.get("content-type");
  if (type) headers["content-type"] = type;

  const res = await adminBackend(`${path.join("/")}${req.nextUrl.search}`, token, { method: req.method, headers, body }).catch(() => null);
  if (!res) return new Response(null, { status: 502 });
  return new Response(res.status === 204 ? null : res.body, {
    status: res.status,
    headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
  });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
