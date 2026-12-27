"use client";

import { useId, useState } from "react";
import { Check, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX = 600;
const MIN = 10;

/** Send a note or suggestion to the team; the message stays typed if sending fails. */
export function FeedbackForm() {
  const errorId = useId();
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = message.trim();
    if (text.length < MIN) {
      setError("پیامت حداقل ۱۰ حرف باشه تا بفهمیم چی می‌گی.");
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, ...(contact.trim() ? { contact: contact.trim() } : {}) }),
      });
      if (!res.ok) {
        setError(
          res.status === 401
            ? "برای فرستادن پیام باید وارد حسابت بشی."
            : res.status === 429
              ? "یه کم صبر کن و بعد دوباره بفرست."
              : res.status === 502 || res.status === 503
                ? "راه ارسال پیام الان فعال نیست. یه کم بعد دوباره امتحان کن."
                : "نفرستاد شد. دوباره امتحان کن.",
        );
        return;
      }
      setSent(true);
      setMessage("");
      setContact("");
    } catch {
      setError("به سرور وصل نشد. اینترنتت را چک کن و دوباره امتحان کن.");
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Card className="animate-in-up border-primary-line bg-primary-soft p-5" role="status">
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-5" strokeWidth={3} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-primary">پیامت رسید</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              ممنون که کمک می‌کنی لاکی فن بهتر شه. اگه راه ارتباطی گذاشته باشی، لازم شد جوابت را می‌دیم.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline underline-offset-4 outline-none hover:decoration-2 focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              یه پیام دیگه
            </button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="border-line-strong bg-surface-2 p-5">
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="feedback-message">پیام تو</Label>
            <span className="font-mono text-[11px] text-subtle" aria-hidden="true">
              {formatNumber(message.length)}/{formatNumber(MAX)}
            </span>
          </div>
          <textarea
            id="feedback-message"
            value={message}
            maxLength={MAX}
            rows={4}
            required
            aria-invalid={!!error}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError(null);
            }}
            placeholder="یه ایده، انتقاد یا حتی یه باگ؛ هر چی دیدی بنویس."
            className={cn(
              "min-h-[112px] w-full resize-y rounded-md border border-input bg-background px-3.5 py-3 text-[15px] leading-relaxed font-medium text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-subtle focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 aria-invalid:border-loss aria-invalid:ring-loss/20",
            )}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="feedback-contact">راه ارتباط (اختیاری)</Label>
          <Input
            id="feedback-contact"
            value={contact}
            maxLength={80}
            onChange={(e) => setContact(e.target.value)}
            placeholder="مثلاً @telegram یا شماره‌ات"
            autoComplete="off"
            className="bg-background"
          />
          <p className="text-xs text-muted-foreground">اگه دوست داری جوابت را بدیم، راهی برای جواب دادن بذار.</p>
        </div>

        {error && (
          <p id={errorId} role="alert" className="text-[13px] leading-relaxed text-loss">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={sending}>
          <Send className="rtl:-scale-x-100" aria-hidden="true" />
          {sending ? "صبر کن…" : "فرستادن پیام"}
        </Button>
      </form>
    </Card>
  );
}
