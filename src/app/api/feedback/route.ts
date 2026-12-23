import { z } from "zod";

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

/**
 * Feedback from the About page (`/about`). Sends the note to our Telegram
 * inbox when `TELEGRAM_BOT_TOKEN` + `TELEGRAM_FEEDBACK_CHAT_ID` are set.
 * Without them dev accepts and logs it; production answers 503 so the UI can
 * point at the Telegram bot instead of pretending it was delivered.
 */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "too_many" }, { status: 429 });

  const parsed = Feedback.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });

  const contact = parsed.data.contact || undefined;
  const text = ["پیام تازه از فرم نظرات لاکی فن", parsed.data.message, contact ? `راه ارتباط: ${contact}` : null]
    .filter(Boolean)
    .join("\n\n");

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_FEEDBACK_CHAT_ID;
  if (token && chatId) {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    }).catch(() => null);
    if (!res?.ok) return Response.json({ error: "delivery_failed" }, { status: 502 });
    return new Response(null, { status: 204 });
  }

  // shortcut: without Telegram env, dev only logs the note; set TELEGRAM_* to deliver it
  if (process.env.NODE_ENV !== "production") {
    console.info("[feedback]", text);
    return new Response(null, { status: 204 });
  }
  return Response.json({ error: "unavailable" }, { status: 503 });
}
