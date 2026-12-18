"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";

import { FormBars } from "@/components/footon/form-bars";
import { HitRing } from "@/components/footon/hit-ring";
import { ResultGlyph, displayCount } from "@/components/footon/performance";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { useSplashDone } from "@/components/footon/splash-gate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCelebrations } from "@/lib/gamification/celebrations/store";
import { formatNumber, formatPercent, formatSigned, matchup } from "@/lib/format";
import { usePerformance } from "@/lib/profile/api";
import { RECAP_AWAY_MS, strongestMarket } from "@/lib/profile/performance";
import { cn } from "@/lib/utils";

/** Once per page load: in-app trips back to Home don't count as coming back. */
let openedThisLoad = false;

/** Recent results the sheet draws as bars. */
const FORM_SHOWN = 5;

/** Stagger for the sheet's blocks: they rise in one after another as it opens. */
const rise = (i: number) => ({ animationDelay: `${120 + i * 70}ms` });

/**
 * Home's «خوش برگشتی» sheet: a short read of your record every time you come
 * back to the app (opening it, or returning after 30+ minutes away). Waits for
 * the splash and any celebration. A floodlit hero with your hit-rate ring and
 * three figures, the last five results, your strongest market and last match,
 * then one lime «بیشتر ببین» to Profile's «عملکرد» tab. With no predictions
 * yet it welcomes you and points at a first one instead.
 */
export function PerformanceRecap() {
  const { data: p } = usePerformance();
  const splashDone = useSplashDone();
  const busy = useCelebrations((s) => s.current !== null);
  const [due, setDue] = useState(() => !openedThisLoad);

  useEffect(() => {
    let hiddenAt: number | null = null;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt !== null && Date.now() - hiddenAt >= RECAP_AWAY_MS) setDue(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const open = due && splashDone && !busy && Boolean(p);

  useEffect(() => {
    if (open) openedThisLoad = true;
  }, [open]);

  if (!p) return null;
  const close = () => setDue(false);

  if (p.calls === 0)
    return (
      <Dialog open={open} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>خوش اومدی</DialogTitle>
            <DialogDescription>هنوز پیش‌بینی نکردی. اولین را بزن تا درصد درستی و بهترین بازی‌هات اینجا بیاد.</DialogDescription>
          </DialogHeader>
          <div className="floodlight relative isolate flex h-40 items-center justify-center overflow-hidden rounded-2xl border border-line-strong bg-surface">
            <PitchMarkings variant="none" corners className="-z-10" />
            <HitRing pct={0} right={0} calls={0} />
          </div>
          <Button asChild size="lg" onClick={close}>
            <Link href="/live">
              اولین پیش‌بینی
              <ChevronRight className="size-5 rtl:rotate-180" strokeWidth={2.4} aria-hidden="true" />
            </Link>
          </Button>
        </DialogContent>
      </Dialog>
    );

  const strong = strongestMarket(p);
  const last = p.form.matches[0];
  const form = p.form.matches.slice(0, FORM_SHOWN).map((m) => m.result).toReversed();

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="gap-3">
        <DialogHeader>
          <DialogTitle>خوش برگشتی</DialogTitle>
          <DialogDescription>این کارنامهٔ پیش‌بینی‌هاته تا الان.</DialogDescription>
        </DialogHeader>

        {/* hero: the floodlit canvas, ring in the centre circle, three figures along the bottom */}
        <section
          aria-label="خلاصهٔ عملکرد"
          className="floodlight relative isolate mt-1 animate-in-up overflow-hidden rounded-2xl border border-line-strong bg-surface"
          style={rise(0)}
        >
          <PitchMarkings variant="none" corners className="-z-10" />
          <div className="flex flex-col items-center px-4 pt-5 pb-3">
            <HitRing pct={p.pctRight} right={p.right} calls={p.calls} />
            <p className="mt-2 text-xs text-muted-foreground">
              <span className="font-display text-sm font-bold text-foreground">{formatNumber(p.right)}</span> از {formatNumber(p.calls)} پیش‌بینی درست بود
            </p>
          </div>
          <dl className="grid grid-cols-3 border-t border-line bg-background/40 text-center">
            {[
              { label: "نتیجهٔ دقیق", value: displayCount(p.exactScores), lime: false },
              { label: "بهترین بازی", value: p.bestSlipPoints ? formatSigned(p.bestSlipPoints) : "—", lime: p.bestSlipPoints > 0 },
              {
                label: "برد • باخت",
                value: (
                  <>
                    <span className="text-win">{formatNumber(p.won)}</span>
                    <span className="mx-1 text-sm text-dim-strong">•</span>
                    <span className="text-loss">{formatNumber(p.lost)}</span>
                  </>
                ),
                lime: false,
              },
            ].map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-1 py-3 [&+&]:border-s [&+&]:border-line">
                <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
                <dd className={cn("font-display text-xl leading-none font-bold", s.lime && "text-primary")}>{s.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {form.length > 0 && (
          <div className="flex animate-in-up items-center justify-between gap-4 px-1" style={rise(1)}>
            <p className="shrink-0 text-xs font-semibold text-muted-foreground">{formatNumber(form.length)} بازی آخر</p>
            <FormBars results={form} className="h-7" />
          </div>
        )}

        {(strong || last) && (
          <ul className="animate-in-up overflow-hidden rounded-2xl border border-line bg-surface" style={rise(2)}>
            {strong && (
              <li className="flex items-center gap-3 px-3.5 py-3">
                <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Target className="size-[18px]" strokeWidth={2.2} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-muted-foreground">قوی‌ترینی در</p>
                  <p className="truncate text-sm font-semibold">{strong.label}</p>
                </div>
                <div className="flex w-20 shrink-0 flex-col items-end gap-1.5">
                  <span className="font-display text-lg leading-none font-bold text-primary">{formatPercent(strong.pctRight)}</span>
                  <span className="h-1 w-full overflow-hidden rounded-full bg-track" aria-hidden="true">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${strong.pctRight}%` }} />
                  </span>
                </div>
              </li>
            )}
            {last && (
              <li className="flex items-center gap-3 border-line px-3.5 py-3 [&:nth-child(2)]:border-t">
                <span className="flex size-9 shrink-0 items-center justify-center">
                  <ResultGlyph result={last.result} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-muted-foreground">
                    آخرین بازی • {formatNumber(last.right)} از {formatNumber(last.calls)} درست
                  </p>
                  <p className="truncate text-sm font-semibold">{matchup(last.home, last.away)}</p>
                </div>
                <p className={cn("shrink-0 font-display text-lg leading-none font-bold", last.points > 0 ? "text-primary" : "text-muted-foreground")}>
                  {last.points > 0 ? formatSigned(last.points) : "—"}
                  <span className="ms-1 text-[11px] font-medium">امتیاز</span>
                </p>
              </li>
            )}
          </ul>
        )}

        <Button asChild size="lg" onClick={close} className="mt-1 animate-in-up" style={rise(3)}>
          <Link href="/me#performance">
            بیشتر ببین
            <ChevronRight className="size-5 rtl:rotate-180" strokeWidth={2.4} aria-hidden="true" />
          </Link>
        </Button>
      </DialogContent>
    </Dialog>
  );
}
