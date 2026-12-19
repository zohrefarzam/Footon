"use client";

import { Minus, Plus, Target } from "lucide-react";

import { PageLoader } from "./page-loader";
import { SectionHeading } from "./section-heading";
import { CoinAmount } from "@/components/footon/coin";
import { StarterMissions } from "@/components/footon/missions";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { STARTER_DAYS } from "@/lib/economy";
import { formatNumber } from "@/lib/format";
import type { CoinEntry } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { useWalletData } from "@/lib/wallet/queries";
import type { WalletData } from "@/lib/wallet/schemas";

const fmt = formatNumber;

/** Activity rows in their day groups, keeping the server's newest-first order. */
function byDay(activity: CoinEntry[]) {
  const groups: { day: string; items: CoinEntry[] }[] = [];
  for (const a of activity) {
    const day = a.day ?? "";
    const last = groups.at(-1);
    if (last && last.day === day) last.items.push(a);
    else groups.push({ day, items: [a] });
  }
  return groups;
}

/** Wallet's missions, week, ways to earn and activity, drawn from props (mock or server). */
export function WalletSections({ starter, weekly, earnWays, activity }: WalletData) {
  return (
    <>
      {starter.day <= STARTER_DAYS && starter.missions.length > 0 && <StarterMissions missions={starter.missions} day={starter.day} />}

      {(weekly.mission || weekly.caps.length > 0) && (
        <section aria-labelledby="week-title" className="flex flex-col gap-3">
          <SectionHeading id="week-title" title="این هفته" />
          <Card className="overflow-hidden">
            {weekly.mission && (
              <div className="flex items-center gap-3 px-4 py-3.5">
                <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-3 text-foreground">
                  <Target className="size-5" strokeWidth={2.2} />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <p className="min-w-0 flex-1 truncate text-[15px] font-semibold">{weekly.mission.title}</p>
                    <CoinAmount value={weekly.mission.coins} signed className="text-base" />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Progress
                      value={(weekly.mission.done / weekly.mission.total) * 100}
                      className="flex-1"
                      aria-label={`${fmt(weekly.mission.done)} از ${fmt(weekly.mission.total)} انجام شد`}
                    />
                    <span className="shrink-0 font-display text-[13px] font-bold tabular-nums" aria-hidden="true">
                      {fmt(weekly.mission.done)}/{fmt(weekly.mission.total)}
                    </span>
                  </div>
                </div>
              </div>
            )}
            {weekly.caps.map((c) => (
              <div key={c.id} className="flex flex-col gap-2 border-t border-line px-4 py-3.5 first:border-t-0">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="min-w-0 text-[14px] font-semibold">{c.label}</p>
                  <p className="shrink-0 text-xs text-muted-foreground">
                    <span className="font-display text-sm font-bold text-foreground">{fmt(c.used)}</span> از {fmt(c.cap)} {c.period}
                  </p>
                </div>
                {/* amber: it's a coin allowance, not a score */}
                <Progress value={(c.used / c.cap) * 100} indicatorClassName="bg-live" aria-label={`${c.label}: ${fmt(c.used)} از ${fmt(c.cap)} ${c.period}`} />
              </div>
            ))}
          </Card>
        </section>
      )}

      {earnWays.length > 0 && (
        <section aria-labelledby="earn-title" className="flex flex-col gap-3">
          <SectionHeading id="earn-title" title="راه‌های گرفتن سکه" />
          <Card className="overflow-hidden">
            <ul>
              {earnWays.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
                  <div className="min-w-0 flex-1">
                    <p className="text-[15px] font-semibold">{e.label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{e.detail}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <CoinAmount value={e.coins} signed className="text-base" />
                    <span className="text-[11px] text-muted-foreground">{e.cap}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}

      {activity.length > 0 && (
        <section aria-labelledby="activity-title" className="flex flex-col gap-3">
          <SectionHeading id="activity-title" title="فعالیت" />
          <Card className="overflow-hidden">
            {byDay(activity).map((g, gi) => (
              <div key={`${g.day}-${gi}`} className={cn(gi > 0 && "border-t border-line")}>
                {g.day && (
                  <h3 className="bg-background/40 px-4 py-2 text-xs font-semibold text-muted-foreground">{g.day}</h3>
                )}
                <ul>
                  {g.items.map((a, i) => {
                    const gain = a.amount >= 0;
                    return (
                      <li key={a.id} className={cn("flex items-center gap-3 px-4 py-3", (g.day || i > 0) && "border-t border-line")}>
                        {/* a plus or a minus, so gains and spends differ by shape as well as colour */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex size-9 shrink-0 items-center justify-center rounded-full",
                            gain ? "bg-live-soft text-live" : "border border-line-strong bg-surface-2 text-muted-foreground",
                          )}
                        >
                          {gain ? <Plus className="size-4" strokeWidth={2.6} /> : <Minus className="size-4" strokeWidth={2.6} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold">{a.label}</p>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">{a.reason}</p>
                        </div>
                        <CoinAmount value={a.amount} signed className="text-base" />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </Card>
        </section>
      )}
    </>
  );
}

/** The same sections from the backend; skeleton while loading, a quiet line if it can't load. */
export function WalletLive() {
  const { data, isError } = useWalletData();
  if (data) return <WalletSections {...data} />;
  if (isError) return <p className="text-center text-sm text-muted-foreground">الان نمی‌تونیم فعالیت کیف پولت را نشون بدیم. چند لحظهٔ دیگه دوباره بیا.</p>;
  return <PageLoader />;
}
