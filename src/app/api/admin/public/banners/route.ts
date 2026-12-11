import { adminBackend } from "@/lib/server/admin-session";

/**
 * Home's published banners for every player. The `/api/admin/[...path]` door needs the admin cookie,
 * which players never have, so this narrower route (it wins over the catch-all) asks the backend's
 * public endpoint with no token. GET only.
 */
export async function GET() {
  const res = await adminBackend("public/banners", undefined, { method: "GET", cache: "no-store" }).catch(() => null);
  if (!res) return new Response(null, { status: 502 });
  return new Response(res.body, {
    status: res.status,
    headers: { "content-type": res.headers.get("content-type") ?? "application/json" },
  });
}
