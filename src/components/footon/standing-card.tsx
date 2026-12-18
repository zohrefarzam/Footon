import { ChevronDown, ChevronUp, Globe } from "lucide-react";

import { SectionHeading } from "@/components/footon/section-heading";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatPercent, ordinal } from "@/lib/format";
import type { Standing } from "@/lib/leaderboard/standing";
import { cn } from "@/lib/utils";

/** Places moved, in words and shape: lime chevron up, red chevron down, neutral when still. */
function Movement({ delta }: { delta: number }) {
  if (!delta) return <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted-foreground">بدون تغییر</span>;
  const up = delta > 0;
  const Icon = up ? ChevronUp : ChevronDown;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", up ? "bg-primary-soft text-primary" : "bg-loss-soft text-loss")}>
      <Icon className="size-3.5" strokeWidth={3} aria-hidden="true" />
      <span className="font-display">{formatNumber(Math.abs(delta))}</span> پله {up ? "بالا" : "پایین"}
    </span>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 px-2 py-3.5 text-center [&+&]:border-s [&+&]:border-line">
      <dt className="order-2 text-xs text-muted-foreground">{label}</dt>
      <dd className="order-1 font-display text-[22px] leading-none font-bold">{value}</dd>
      {sub && <dd className="order-3 text-[11px] text-muted-foreground">{sub}</dd>}
    </div>
  );
}

/**
 * Your place among every player (leaderboard `users/{id}/standing`): the rank
 * in display numbers (lime: it's you) with how far it moved, then points,
 * calls right and exact scores. `"loading"` holds the space with a skeleton.
 * Points only: no coins here.
 */
export function StandingCard({ standing: s }: { standing: Standing | "loading" }) {
  return (
    <section aria-labelledby="lb-standing" className="flex flex-col gap-2.5">
      <SectionHeading id="lb-standing" title="رتبهٔ کل" meta={<span className="text-xs font-medium text-muted-foreground">بین همهٔ بازیکن‌ها</span>} />
      {s === "loading" ? (
        <Skeleton className="h-[164px] rounded-2xl" />
      ) : (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-3 px-4 pt-4 pb-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line-strong bg-surface-2 text-muted-foreground">
              <Globe className="size-5" aria-hidden="true" />
            </span>
            {s.rank ? (
              <p className="min-w-0 flex-1 font-display text-[40px] leading-none font-bold text-primary">
                <span className="sr-only">رتبهٔ تو: </span>
                {ordinal(s.rank)}
              </p>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold">هنوز رتبه نداری</p>
                <p className="mt-0.5 text-xs text-muted-foreground">با اولین پیش‌بینی درست وارد جدول کل میشی.</p>
              </div>
            )}
            {s.rank ? <Movement delta={s.movement} /> : null}
          </div>
          <dl className="grid grid-cols-3 border-t border-line">
            <Stat label="امتیاز" value={formatNumber(s.points)} />
            <Stat label="درست" value={`${formatNumber(s.right)} از ${formatNumber(s.calls)}`} sub={s.hitRate !== undefined ? formatPercent(s.hitRate) : undefined} />
            <Stat label="نتیجهٔ دقیق" value={formatNumber(s.exactScores)} />
          </dl>
        </Card>
      )}
    </section>
  );
}
