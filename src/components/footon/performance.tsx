import { Check, Crosshair, Minus, Radio, Star, Target, X, Zap } from "lucide-react";

import { CoinAmount } from "@/components/footon/coin";
import { EmptyState } from "@/components/footon/empty-state";
import { FormBars } from "@/components/footon/form-bars";
import { HitRing } from "@/components/footon/hit-ring";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { SectionHeading } from "@/components/footon/section-heading";
import { Card } from "@/components/ui/card";
import { formatNumber, formatPercent, formatSigned, formatTimes, ltr, matchup } from "@/lib/format";
import { STRONG_MARKET_MIN_CALLS, strongestMarket, type FormMatch, type Performance } from "@/lib/profile/performance";
import { cn } from "@/lib/utils";

/** Recent matches shown before the rest fold away. */
const SHOWN_MATCHES = 4;

const day = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", timeZone: "Asia/Tehran" });

/** Blocks rise in one after another when the tab opens. */
const rise = (i: number) => ({ animationDelay: `${i * 70}ms` });

/** A 0–100 share as a thin track (fill from the start edge). */
function Bar({ pct, className, fill = "bg-foreground/70" }: { pct: number; className?: string; fill?: string }) {
  return (
    <span aria-hidden="true" className={cn("block h-1.5 overflow-hidden rounded-full bg-track", className)}>
      <span className={cn("block h-full rounded-full", fill)} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </span>
  );
}

const resultGlyph = {
  W: { icon: Check, label: "درست", className: "bg-primary-soft text-primary" },
  L: { icon: X, label: "غلط", className: "border border-loss text-loss" },
  V: { icon: Minus, label: "باطل", className: "bg-surface-3 text-muted-foreground" },
} as const;

/** A count in display size: a lone Persian zero is a dot there, so none reads as a dash. */
export const displayCount = (n: number) => (n ? formatNumber(n) : "—");

/** A match's outcome as shape + colour: soft-lime ✓, loss-ring ✗, neutral – (void). */
export function ResultGlyph({ result }: { result: FormMatch["result"] }) {
  const g = resultGlyph[result];
  return (
    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", g.className)}>
      <g.icon className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
      <span className="sr-only">{g.label}</span>
    </span>
  );
}

function MatchLine({ m }: { m: FormMatch }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-line">
      <ResultGlyph result={m.result} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{matchup(m.home, m.away)}</p>
        <p className="text-xs text-muted-foreground">
          {day.format(new Date(m.kickoffUtc))} • {formatNumber(m.right)} از {formatNumber(m.calls)} درست
        </p>
      </div>
      <p className={cn("shrink-0 font-display text-base font-bold", m.points > 0 ? "text-primary" : "text-muted-foreground")}>
        {m.points > 0 ? formatSigned(m.points) : "—"}
        <span className="ms-1 text-xs font-medium">امتیاز</span>
      </p>
    </li>
  );
}

/** One cell of the figures grid: an icon chip, the number in display, what it is. */
function Figure({
  icon: Icon,
  value,
  label,
  sub,
  tone,
}: {
  icon: typeof Star;
  value: React.ReactNode;
  label: string;
  sub: string;
  tone?: "primary" | "live";
}) {
  return (
    <div className="relative p-4">
      <span
        aria-hidden="true"
        className={cn(
          "absolute end-3 top-3 flex size-7 items-center justify-center rounded-lg",
          tone === "primary" ? "bg-primary-soft text-primary" : tone === "live" ? "bg-live-soft text-live" : "bg-surface-3 text-muted-foreground",
        )}
      >
        <Icon className="size-3.5" strokeWidth={2.2} />
      </span>
      <div className="flex flex-col-reverse gap-1.5 pt-1">
        <dt className="text-xs text-muted-foreground">
          <span className="block font-semibold text-foreground/90">{label}</span>
          {sub}
        </dt>
        <dd className={cn("font-display text-[26px] leading-none font-bold", tone === "primary" && "text-primary", tone === "live" && "text-live")}>{value}</dd>
      </div>
    </div>
  );
}

/**
 * Profile's «عملکرد» tab: everything `users/{id}/performance` sends, in blocks
 * that never mix points and coins. A floodlit hero with your hit-rate ring
 * (the same ring as Home's recap), four figures, where you are strongest, your
 * coins, then your recent matches. `own={false}` swaps the second-person copy
 * when the same record is opened for a friend.
 */
export function PerformanceView({ data: p, own = true }: { data: Performance; own?: boolean }) {
  if (p.calls === 0)
    return own ? (
      <EmptyState title="هنوز پیش‌بینی نکردی" body="اولین پیش‌بینی را بزن تا اینجا پر بشه." action={{ label: "یه بازی پیدا کن", href: "/live" }} />
    ) : (
      <EmptyState title="هنوز پیش‌بینی نکرده" body="وقتی اولین پیش‌بینی‌اش را بزند، کارنامه‌اش اینجا میاد." />
    );

  const t = own
    ? {
        exactSub: "بار درست زدی",
        liveEmpty: "هنوز جواب ندادی",
        marketsTitle: "کجا قوی‌تری",
        noStrong: `با ${formatNumber(STRONG_MARKET_MIN_CALLS)} پیش‌بینی از یک نوع، قوی‌ترینت معلوم میشه.`,
      }
    : {
        exactSub: "بار درست زده",
        liveEmpty: "هنوز جواب نداده",
        marketsTitle: "کجا قوی‌تره",
        noStrong: `با ${formatNumber(STRONG_MARKET_MIN_CALLS)} پیش‌بینی از یک نوع، قوی‌ترینش معلوم میشه.`,
      };
  const strong = strongestMarket(p);
  const recent = p.form.matches;
  const livePct = p.live.answered ? (p.live.right / p.live.answered) * 100 : 0;
  const coinMax = p.coins ? Math.max(p.coins.staked, p.coins.payout, 1) : 1;

  return (
    <div className="flex flex-col gap-[18px]">
      {/* hero: the floodlit card, ring on the start side, record beside it, won / lost / void along the bottom */}
      <section aria-label="درصد درستی" className="floodlight relative isolate animate-in-up overflow-hidden rounded-2xl border border-line-strong bg-surface" style={rise(0)}>
        <PitchMarkings variant="none" corners className="-z-10" />
        <div className="flex items-center gap-4 p-4 max-[359px]:flex-col max-[359px]:text-center">
          <HitRing pct={p.pctRight} right={p.right} calls={p.calls} size={116} stroke={8} />
          <div className="flex min-w-0 flex-col gap-1.5 max-[359px]:items-center">
            <p className="text-xs font-semibold text-muted-foreground">کارنامهٔ پیش‌بینی</p>
            <p className="text-sm text-muted-foreground">
              <span className="font-display text-[28px] leading-none font-bold text-foreground">{formatNumber(p.right)}</span> از{" "}
              <span className="font-display text-lg font-bold text-foreground">{formatNumber(p.calls)}</span> درست
            </p>
            {strong ? (
              <span className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                <Target className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
                قوی‌ترین: {strong.label}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">{t.noStrong}</span>
            )}
          </div>
        </div>
        <dl className="grid grid-cols-3 border-t border-line bg-background/40 text-center">
          {[
            { label: "برد", value: p.won, className: "text-win" },
            { label: "باخت", value: p.lost, className: "text-loss" },
            { label: "باطل", value: p.voids, className: "" },
          ].map((s) => (
            <div key={s.label} className="flex flex-col-reverse gap-1 py-3 [&+&]:border-s [&+&]:border-line">
              <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
              <dd className={cn("font-display text-xl leading-none font-bold", s.value > 0 && s.className)}>{displayCount(s.value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* four figures, one divided card */}
      <Card className="animate-in-up overflow-hidden p-0" style={rise(1)}>
        <dl className="grid grid-cols-2 [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line [&>*:nth-child(odd)]:border-e [&>*:nth-child(odd)]:border-line">
          <Figure icon={Crosshair} value={displayCount(p.exactScores)} label="نتیجهٔ دقیق" sub={t.exactSub} />
          <Figure icon={Star} value={p.bestSlipPoints ? formatSigned(p.bestSlipPoints) : "—"} label="بهترین بازی" sub="امتیاز در یک بازی" tone={p.bestSlipPoints ? "primary" : undefined} />
          <Figure
            icon={Radio}
            value={
              p.live.answered ? (
                <>
                  {formatNumber(p.live.right)}
                  <span className="text-base text-muted-foreground"> از {formatNumber(p.live.answered)}</span>
                </>
              ) : (
                "—"
              )
            }
            label="سؤال‌های زنده"
            sub={p.live.answered ? `${formatPercent(livePct)} درست` : t.liveEmpty}
          />
          <Figure icon={Zap} value={p.avgWinningMultiplier ? formatTimes(p.avgWinningMultiplier) : "—"} label="ضریب بردهات" sub="به‌طور میانگین" tone={p.avgWinningMultiplier ? "live" : undefined} />
        </dl>
      </Card>

      {p.markets.length > 0 && (
        <section aria-labelledby="perf-markets" className="flex animate-in-up flex-col gap-2.5" style={rise(2)}>
          <SectionHeading id="perf-markets" title={t.marketsTitle} />
          <Card className="overflow-hidden p-0">
            <ol>
              {p.markets.map((m, i) => {
                const best = m === strong;
                return (
                  <li
                    key={m.label}
                    aria-label={`${m.label}: ${formatNumber(m.right)} از ${formatNumber(m.calls)} درست، ${formatPercent(m.pctRight)}`}
                    className={cn("flex items-center gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-line", best && "bg-primary-soft/60")}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold",
                        best ? "bg-primary text-primary-foreground" : "bg-surface-3 text-muted-foreground",
                      )}
                    >
                      {formatNumber(i + 1)}
                    </span>
                    <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                          <span className="truncate">{m.label}</span>
                          {best && <span className="shrink-0 text-[11px] font-semibold text-primary">قوی‌ترین</span>}
                        </p>
                        {/* two flex items: digits side by side in one run would read as one number */}
                        <p className="flex shrink-0 items-baseline gap-2">
                          <span className="text-xs text-muted-foreground">
                            {formatNumber(m.right)} از {formatNumber(m.calls)}
                          </span>
                          <span className={cn("font-display text-base font-bold", best ? "text-primary" : "text-foreground")}>{formatPercent(m.pctRight)}</span>
                        </p>
                      </div>
                      <Bar pct={m.pctRight} fill={best ? "bg-primary" : m.pctRight ? "bg-foreground/70" : "bg-transparent"} />
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        </section>
      )}

      {p.coins && (
        <section aria-labelledby="perf-coins" className="flex animate-in-up flex-col gap-2.5" style={rise(3)}>
          <SectionHeading id="perf-coins" title="سکه‌ها" />
          <Card className="gap-4 p-4">
            <div className="flex items-end justify-between gap-3">
              <div className="flex flex-col-reverse gap-1">
                <p className="text-xs text-muted-foreground">حساب آخر</p>
                <CoinAmount value={p.coins.net} signed className="text-[28px] leading-none [&>span:nth-child(2)]:size-5" />
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold",
                  p.coins.roiPct > 0 ? "bg-live-soft text-live" : "bg-surface-3 text-muted-foreground",
                )}
              >
                بازده {ltr(`${p.coins.roiPct > 0 ? "+" : ""}${formatPercent(p.coins.roiPct)}`)}
              </span>
            </div>
            <dl className="flex flex-col gap-3">
              {[
                { label: "روی پیش‌بینی‌ها گذاشتی", value: p.coins.staked, fill: "bg-foreground/50", amount: "text-muted-foreground" },
                { label: "برگشت", value: p.coins.payout, fill: "bg-live", amount: "" },
              ].map((r) => (
                <div key={r.label} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-sm">{r.label}</dt>
                    <dd>
                      <CoinAmount value={r.value} className={cn("text-base", r.amount)} />
                    </dd>
                  </div>
                  <Bar pct={(r.value / coinMax) * 100} fill={r.fill} className="h-2" />
                </div>
              ))}
            </dl>
          </Card>
        </section>
      )}

      {recent.length > 0 && (
        <section aria-labelledby="perf-recent" className="flex animate-in-up flex-col gap-2.5" style={rise(4)}>
          <SectionHeading id="perf-recent" title="بازی‌های اخیر" meta={<span className="text-xs text-muted-foreground">{formatPercent(p.form.pctRight)} درست</span>} />
          <Card className="overflow-hidden p-0">
            <div className="flex items-end justify-between gap-4 border-b border-line p-4">
              <dl className="flex shrink-0 gap-4">
                {[
                  { label: "برد", value: p.form.won, className: "text-win" },
                  { label: "باخت", value: p.form.lost, className: "text-loss" },
                  { label: "باطل", value: p.form.voids, className: "" },
                ].map((s) => (
                  <div key={s.label} className="flex flex-col-reverse">
                    <dt className="text-[11px] text-muted-foreground">{s.label}</dt>
                    <dd className={cn("font-display text-lg leading-none font-bold", s.value > 0 && s.className)}>{displayCount(s.value)}</dd>
                  </div>
                ))}
              </dl>
              {/* bars read oldest → newest */}
              <FormBars results={recent.map((m) => m.result).toReversed()} className="h-10" />
            </div>
            <ul aria-label="بازی‌های اخیر">
              {recent.slice(0, SHOWN_MATCHES).map((m) => (
                <MatchLine key={m.id} m={m} />
              ))}
            </ul>
            {recent.length > SHOWN_MATCHES && (
              <details className="group border-t border-line">
                <summary className="flex h-11 cursor-pointer list-none items-center justify-center text-[13px] font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 group-open:hidden [&::-webkit-details-marker]:hidden">
                  همهٔ بازی‌ها ({formatNumber(recent.length)})
                </summary>
                <ul aria-label="بازی‌های قبلی">
                  {recent.slice(SHOWN_MATCHES).map((m) => (
                    <MatchLine key={m.id} m={m} />
                  ))}
                </ul>
              </details>
            )}
          </Card>
        </section>
      )}
    </div>
  );
}
