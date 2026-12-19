import { Check } from "lucide-react";

import { Card } from "@/components/ui/card";
import { STARTER_DAYS, STARTER_TOTAL } from "@/lib/economy";
import type { Mission } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { CoinAmount } from "./coin";
import { SectionHeading } from "./section-heading";
import { formatNumber } from "@/lib/format";

/**
 * The first-week starter missions: 15,000 coins paid one real action at a
 * time. Done rows say why they paid ("You watched to the final whistle") so
 * the coins read as earned, not gifted. Open rows show what's still on offer.
 */
export function StarterMissions({ missions, day }: { missions: Mission[]; day: number }) {
  const done = missions.filter((m) => m.done);
  const earned = done.reduce((s, m) => s + m.coins, 0);
  const daysLeft = Math.max(0, STARTER_DAYS - day);
  // open missions first: they're the ones you can act on
  const ordered = [...missions.filter((m) => !m.done), ...done];

  return (
    <section aria-labelledby="starter-title" className="flex flex-col gap-3">
      <SectionHeading
        id="starter-title"
        title="هفتهٔ اول"
        meta={
          <span className="ms-auto shrink-0 rounded-full border border-line-strong bg-surface-2 px-2.5 py-0.5 text-xs text-muted-foreground">
            روز <span className="font-display font-bold text-foreground">{formatNumber(day)}</span> از {formatNumber(STARTER_DAYS)}
            {daysLeft > 0 && ` • ${formatNumber(daysLeft)} روز مانده`}
          </span>
        }
      />
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 px-4 pt-4 pb-4">
          <p className="flex items-baseline gap-1.5">
            <span className="font-display text-[28px] leading-none font-bold text-live">{formatNumber(earned)}</span>
            <span className="text-[13px] text-muted-foreground">از {formatNumber(STARTER_TOTAL)} سکه گرفتی</span>
          </p>
          {/* one segment per mission: done ones lime, open ones an empty track */}
          <div role="img" aria-label={`${formatNumber(done.length)} از ${formatNumber(missions.length)} مأموریت انجام شد`} className="flex gap-1">
            {missions.map((m) => (
              <span key={m.id} className={cn("h-1.5 flex-1 rounded-full", m.done ? "bg-primary" : "bg-track")} />
            ))}
          </div>
        </div>
        <ol>
          {ordered.map((m) => (
            <li key={m.id} className="flex items-center gap-3 border-t border-line px-4 py-3">
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full",
                  m.done ? "bg-primary-soft text-primary" : "border-[1.5px] border-dashed border-line-strong",
                )}
              >
                {m.done && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-[15px] font-semibold", m.done && "text-muted-foreground")}>{m.title}</p>
                {m.done && <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.done}</p>}
              </div>
              <span className="sr-only">{m.done ? "انجام شد." : "باز."}</span>
              <CoinAmount value={m.coins} signed className={cn("text-base", m.done && "text-muted-foreground")} />
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}
