import { ChevronDown, Coins } from "lucide-react";

import { CoinAmount } from "@/components/footon/coin";
import { formatNumber, formatPercent, formatSigned, ltr } from "@/lib/format";
import type { Performance } from "@/lib/profile/performance";
import { cn } from "@/lib/utils";

function Meter({ pct, fill }: { pct: number; fill: string }) {
  return (
    <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-track">
      <span className={cn("block h-full rounded-full", fill)} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </span>
  );
}

/**
 * The predictions page's collapsible coin record: closed it reads just the net
 * profit or loss; opened it breaks down coins won and spent, ROI and the rest
 * of the record. `coins` comes from the server's performance endpoint.
 */
export function PredictionsPerformance({ performance: p }: { performance: Performance }) {
  if (!p.coins) return null;
  const c = p.coins;
  const max = Math.max(c.staked, c.payout, 1);
  const netLabel = c.net > 0 ? "سود کلی" : c.net < 0 ? "ضرر کلی" : "سربه‌سر";
  const roiText = ltr(`${c.roiPct > 0 ? "+" : ""}${formatPercent(c.roiPct)}`);

  return (
    <details className="group animate-in-up overflow-hidden rounded-2xl border border-line-strong bg-surface">
      <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-live-soft text-live">
          <Coins className="size-5" strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold text-muted-foreground">کارنامهٔ پیش‌بینی‌ها</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <CoinAmount value={c.net} signed className="text-xl leading-none" />
            <span className="text-xs text-muted-foreground">{netLabel}</span>
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="flex flex-col gap-4 border-t border-line p-4">
        <dl className="flex flex-col gap-3">
          {[
            { label: "سکه برده‌ای", value: c.payout, fill: "bg-live" },
            { label: "سکه خرج کردی", value: c.staked, fill: "bg-foreground/50" },
          ].map((r) => (
            <div key={r.label} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-sm">{r.label}</dt>
                <dd>
                  <CoinAmount value={r.value} className="text-base" />
                </dd>
              </div>
              <Meter pct={(r.value / max) * 100} fill={r.fill} />
            </div>
          ))}
        </dl>

        <dl className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-background/40 [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line [&>*:nth-child(odd)]:border-e [&>*:nth-child(odd)]:border-line">
          {[
            { label: "دقت", value: formatPercent(p.pctRight), sub: `${formatNumber(p.right)} از ${formatNumber(p.calls)} درست`, tone: "" },
            { label: "بازده", value: roiText, sub: "روی سکه‌ها", tone: c.roiPct > 0 ? "text-live" : "" },
            { label: "نتیجهٔ دقیق", value: p.exactScores ? formatNumber(p.exactScores) : "—", sub: "بار درست زدی", tone: "" },
            {
              label: "بهترین بازی",
              value: p.bestSlipPoints ? formatSigned(p.bestSlipPoints) : "—",
              sub: "امتیاز در یک بازی",
              tone: p.bestSlipPoints > 0 ? "text-primary" : "",
            },
          ].map((s) => (
            <div key={s.label} className="flex flex-col-reverse gap-1 px-3 py-2.5">
              <dt className="text-[11px] text-muted-foreground">
                <span className="block text-xs font-semibold text-foreground/90">{s.label}</span>
                {s.sub}
              </dt>
              <dd className={cn("font-display text-lg leading-none font-bold", s.tone)}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </details>
  );
}
