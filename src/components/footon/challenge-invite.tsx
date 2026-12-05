"use client";

import { useState } from "react";
import { Check, Copy, Send, UserPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { shareToTelegram } from "@/lib/gamification/share";
import { track } from "@/lib/track";

/**
 * Invite friends to a challenge you're in: its link (the server's), a copy stub
 * and the Telegram share, the one lime action on the League tab.
 */
export function ChallengeInvite({ name, link, code, match }: { name: string; link: string; code: string; match: string }) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  // the server's link when it sent one; otherwise the code alone, which friends can join with
  const url = link ? `https://${link}` : code;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard can be blocked; still show feedback */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const share = async () => {
    const method = await shareToTelegram({ text: `بیا توی چالش «${name}» تا ببینیم کی بهتر پیش‌بینی می‌کنه. ${match}${link ? "" : ` • کد: ${code}`}`, ...(link ? { url } : {}) });
    if (method) {
      setSent(true);
      setTimeout(() => setSent(false), 2400);
      track("card_shared", { surface: "league_invite", method });
    }
  };

  const shown = code || link;
  return (
    <Card className="gap-4 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-md bg-surface-3 text-foreground" aria-hidden="true">
          <UserPlus className="size-5" />
        </span>
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold">دوستات را دعوت کن</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">هر کی لینک را باز کنه می‌تونه به چالش بپیونده.</p>
        </div>
      </div>

      {/* the invite as a ticket stub: the code, tap to copy the link */}
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "لینک کپی شد" : "کپی لینک دعوت"}
        className="bg-dots group flex items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface-2 px-4 py-3 text-start outline-none transition-colors duration-150 hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-[0.98] ease-spring"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-muted-foreground">{code ? "کد چالش" : "لینک دعوت"}</span>
          <span className="mt-0.5 block truncate font-mono text-[22px] leading-7 font-semibold tracking-[0.14em] max-[359px]:text-[19px] max-[359px]:tracking-[0.06em]">
            <bdi lang="en" dir="ltr">{shown}</bdi>
          </span>
        </span>
        <span aria-live="polite" className={copied ? "inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-primary" : "inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-muted-foreground group-hover:text-foreground"}>
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          <span className="max-[359px]:sr-only">{copied ? "کپی شد" : "کپی لینک"}</span>
        </span>
      </button>
      {link && code && (
        <p className="-mt-2 truncate font-mono text-[11px] text-muted-foreground">
          <bdi lang="en" dir="ltr">{link}</bdi>
        </p>
      )}

      <Button size="lg" className="w-full" onClick={share} disabled={!url}>
        {sent ? <Check /> : <Send className="rtl:-scale-x-100" />}
        {sent ? "رفت" : "ارسال در تلگرام"}
      </Button>
    </Card>
  );
}
