import type { NextRequest } from "next/server";

import { accessToken, backend, refreshSession } from "@/lib/server/session";

/**
 * Same-origin door to the backend (`/api/gamification/me/progress` →
 * `api.rayenx.ir/api/gamification/me/progress`): adds the Bearer token from
 * the cookie, and refreshes it once on a 401.
 */
async function handle(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const target = `${path.join("/")}${req.nextUrl.search}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();

  const send = (token: string) => {
    const headers: Record<string, string> = { authorization: `Bearer ${token}` };
    // accept: SignalR's Server-Sent Events transport (the match hub) is told apart by `text/event-stream`
    for (const h of ["content-type", "idempotency-key", "accept"]) {
      const v = req.headers.get(h);
      if (v) headers[h] = v;
    }
    // the browser leaving (a closed live stream, a navigation) ends the backend call too
    return backend(target, { method: req.method, headers, body, signal: req.signal });
  };

  // sliding session: a token that's gone or about to run out is refreshed before the call
  const token = await accessToken();
  if (!token) return new Response(null, { status: 401 });

  let res = await send(token).catch(() => null);
  if (res?.status === 401) {
    const fresh = await refreshSession();
    if (!fresh) return new Response(null, { status: 401 });
    res = await send(fresh).catch(() => null);
  }
  if (!res) return new Response(null, { status: 502 });

  const type = res.headers.get("content-type") ?? "application/json";
  return new Response(res.body, {
    status: res.status,
    // a live stream must reach the browser event by event, never cached or buffered on the way
    headers: type.startsWith("text/event-stream") ? { "content-type": type, "cache-control": "no-cache, no-transform", "x-accel-buffering": "no" } : { "content-type": type },
  });
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
