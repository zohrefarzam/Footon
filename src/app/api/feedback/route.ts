import { z } from "zod";

import { accessToken, backend, refreshSession } from "@/lib/server/session";

const Feedback = z.object({
  message: z.string().trim().min(10).max(600),
  contact: z.string().trim().max(80).optional(),
});

const LIMIT = 5;
const WINDOW_MS = 60_000;

// simple per-IP cap so a public form can't flood the inbox
const g = globalThis as { __lfFeedback?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__lfFeedback ??= new Map<string, number[]>());

function limited(ip: string): boolean {
  const now = Date.now();
  const mine = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (mine.length >= LIMIT) return true;
  mine.push(now);
  hits.set(ip, mine);
  return false;
}

/** Feedback from the About page (`/about`), sent to the backend feedback service. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "too_many" }, { status: 429 });

  const parsed = Feedback.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const send = (token: string) =>
    backend("feedback/feedback", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ text: parsed.data.message, contact: parsed.data.contact || null }),
    });

  const token = await accessToken();
  if (!token) return Response.json({ error: "unauthorized" }, { status: 401 });

  let res = await send(token).catch(() => null);
  if (res?.status === 401) {
    const fresh = await refreshSession();
    if (!fresh) return Response.json({ error: "unauthorized" }, { status: 401 });
    res = await send(fresh).catch(() => null);
  }
  if (!res) return Response.json({ error: "unavailable" }, { status: 502 });
  if (!res.ok) return Response.json({ error: "rejected" }, { status: res.status === 401 ? 401 : 502 });
  return Response.json(await res.json().catch(() => ({ ok: true })));
}
