"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, ChevronUp, CircleDot, Flag, Goal, Lock, Pencil, Swords, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PREDICTION_MIN_STAKE, STAKE_STEPS, CHALLENGE_POINTS, challengePickPoints, formatCoins, marketPayout, payout, POINTS_PER_RIGHT_CALL } from "@/lib/economy";
import type { ChallengeRules, Team } from "@/lib/mock-data";
import {
  PREDICTION_LABELS,
  PREDICTION_TYPES,
  pickLabel,
  predictionOptions,
  predictionSummary,
  type Prediction,
  type PredictionType,
} from "@/lib/predictions";
import type { MatchMarkets } from "@/lib/slips/api";
import { newIdempotencyKey, outbox, useOutboxEntry, type OutboxEntry } from "@/lib/gamification/outbox";
import { userTimeZone } from "@/lib/gamification/day";
import { cn } from "@/lib/utils";
import { BoostBadge } from "./boost-badge";
import { Coin, CoinAmount } from "./coin";
import { Football } from "./football";
import { ScoreBoard } from "./score-board";
import { formatNumber, formatSigned, formatTimes, toLatinDigits } from "@/lib/format";

/** The markets behind the "More" disclosure: everything but the score and the result. */
const MORE: PredictionType[] = PREDICTION_TYPES.filter((t) => t !== "score" && t !== "result");

/** One answer as a chip: the label, and the coin multiplier under it when the server priced it. */
function OptionChip({ label, multiplier, on, className, ...props }: React.ComponentProps<"button"> & { label: string; multiplier?: number; on: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "flex min-h-9 min-w-0 flex-1 flex-col items-center justify-center rounded-sm border px-2 py-1 outline-none transition-[transform,background-color,border-color,color] duration-150 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
        on ? "border-primary-line bg-primary-soft text-primary" : "border-line-strong bg-surface-2 text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <span className="w-full truncate text-[13px] font-semibold">{label}</span>
      {multiplier !== undefined && <span className={cn("font-display text-xs font-bold", on ? "text-primary" : "text-live")}>{formatTimes(multiplier)}</span>}
    </button>
  );
}

export function TypeIcon({ type, className }: { type: PredictionType; className?: string }) {
  const c = cn("size-4 shrink-0", className);
  switch (type) {
    case "score":
      return <Goal className={c} aria-hidden="true" />;
    case "result":
      return <Swords className={c} aria-hidden="true" />;
    case "goals":
      return <Football className={c} />;
    case "corners":
      return <Flag className={c} aria-hidden="true" />;
    case "yellows":
      return <span aria-hidden="true" className="mx-1 h-3.5 w-2.5 shrink-0 rounded-[2px] bg-booking-yellow" />;
    case "red":
      return <span aria-hidden="true" className="mx-1 h-3.5 w-2.5 shrink-0 rounded-[2px] bg-booking-red" />;
    case "penalty":
      return <CircleDot className={c} aria-hidden="true" />;
  }
}

export type PredictionBuilderProps = {
  match: {
    id: string;
    status: "live" | "upcoming" | "finished";
    kickoff?: string;
    /** Kickoff instant (ISO): the server keys the streak day from it. */
    kickoffAt?: string;
    home: string;
    away: string;
    boost?: boolean;
  };
  /** Both sides, for the score picker's crests. Falls back to the names. */
  teams?: { home: Team; away: Team };
  /** What you've already locked on this match. */
  initial?: Prediction[];
  /** The challenge's stake rules, when you play this match in one. */
  rules?: ChallengeRules & { league: string; setBy?: string };
  /** Backend friends' challenge: picks cost no coins and score points (10 × multiplier), so no stakes, sheet or balance. */
  challenge?: { league: string };
  balance: number;
  /** Backend: saves the slip. Resolves false when it didn't reach the server (the slip then stays open). */
  onLock?: (items: Prediction[]) => Promise<boolean>;
  /** Backend: the server's prices. Options, payouts and XP then come from here instead of the fixed rules. */
  markets?: Pick<MatchMarkets, "boost" | "options">;
};

/**
 * Set your own predictions on a match: tap a type (Win / draw, Goals, Corners,
 * Cards, Penalty) to add it, pick an answer, put a stake on it, lock them in.
 * Until kickoff the slip stays editable; after it, it reads back right / wrong.
 * A challenge can fix the stake per prediction and cap the total.
 */
export function PredictionBuilder({ match: m, teams, initial = [], rules, challenge, balance, onLock, markets }: PredictionBuilderProps) {
  const free = !!challenge;
  const open = m.status === "upcoming";
  const [items, setItems] = useState<Prediction[]>(initial);
  const [locked, setLocked] = useState(initial.length > 0);
  const [seq, setSeq] = useState(0);
  const [sendKey, setSendKey] = useState<string | null>(null);
  const sending = useOutboxEntry(sendKey);
  /** Set when you lock in during this visit: drives the confirmation. */
  const [justLocked, setJustLocked] = useState(false);
  const fixed = rules && rules.stake !== "free" ? rules.stake.fixed : undefined;
  const editing = open && !locked;

  const minFor = (t: PredictionType) => (free ? 0 : (fixed ?? PREDICTION_MIN_STAKE[t]));
  const toggleType = (t: PredictionType) => {
    if (items.some((p) => p.type === t)) setItems((xs) => xs.filter((p) => p.type !== t));
    else {
      setItems((xs) => [...xs, { id: `new-${seq}`, type: t, pick: "", stake: minFor(t) }]);
      setSeq((n) => n + 1);
    }
  };
  const update = (id: string, patch: Partial<Prediction>) => setItems((xs) => xs.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  const scoreItem = items.find((p) => p.type === "score");
  const [slipOpen, setSlipOpen] = useState(false);
  const resultItem = items.find((p) => p.type === "result");
  /** Picks an answer for a market; tapping your current answer again takes the market off the slip. */
  const choose = (t: PredictionType, pick: string) => {
    const item = items.find((p) => p.type === t);
    if (item?.pick === pick) toggleType(t);
    else if (item) update(item.id, { pick });
    else {
      setItems((xs) => [...xs, { id: `new-${seq}`, type: t, pick, stake: minFor(t) }]);
      setSeq((n) => n + 1);
    }
  };
  const quote = (p: Pick<Prediction, "type" | "pick">) => markets?.options[p.type]?.find((o) => o.pick === p.pick);
  const offered = (t: PredictionType) => !markets || !!markets.options[t]?.length;
  const optionsFor = (t: PredictionType): { value: string; label: string; multiplier?: number }[] =>
    markets?.options[t]?.map((o) => ({ value: o.pick, label: pickLabel(t, o.pick, m.home, m.away), multiplier: o.multiplier })) ?? predictionOptions(t, m.home, m.away);
  /** What a right call pays: the server's price when there is one, else the fixed rule. Unpicked on a priced match pays nothing yet. */
  const winOf = (p: Prediction) => {
    const q = quote(p);
    return q ? marketPayout(p.stake, q.multiplier, markets?.boost) : markets ? 0 : payout(p.stake, m.boost);
  };
  /** In a challenge: the points a right pick scores. The server's figures win (settled points, then the saved multiplier); the live quote only prices a pick not saved yet. */
  const pointsOf = (p: Prediction) => (p.result === "right" && p.points != null ? p.points : challengePickPoints(p.multiplier ?? quote(p)?.multiplier ?? 1));
  const sides = teams ?? {
    home: { code: m.home.slice(0, 3).toUpperCase(), name: m.home },
    away: { code: m.away.slice(0, 3).toUpperCase(), name: m.away },
  };
  // the slip is saved the moment you lock it; the server call (and any
  // reward) follows, and a failed send stays retryable with the same key
  const [saveFailed, setSaveFailed] = useState(false);
  const lockIn = async () => {
    setLocked(true);
    setJustLocked(true);
    setSaveFailed(false);
    if (onLock && !(await onLock(items))) {
      setLocked(false);
      setJustLocked(false);
      setSaveFailed(true);
      return;
    }
    const key = newIdempotencyKey(`pred_${m.id}`);
    setSendKey(key);
    void outbox.getState().send({
      kind: "prediction",
      input: { idempotencyKey: key, matchId: m.id, kickoff: m.kickoffAt ?? new Date().toISOString(), count: items.length, timeZone: userTimeZone() },
    });
  };
  const edit = () => {
    setLocked(false);
    setJustLocked(false);
  };

  const total = items.reduce((s, p) => s + p.stake, 0);
  const wins = items.reduce((s, p) => s + winOf(p), 0);
  const xp = markets ? items.reduce((s, p) => s + (quote(p)?.points ?? 0), 0) : items.length * POINTS_PER_RIGHT_CALL;
  const more = MORE.filter(offered);
  const moreCount = items.filter((p) => MORE.includes(p.type)).length;

  /** A market's answers as chips, each with its price; the chosen one is soft lime. */
  const optionRow = (t: PredictionType, labelledBy: string, chipClass?: string) => {
    const pick = items.find((p) => p.type === t)?.pick;
    return (
      <div role="group" aria-labelledby={labelledBy} className="flex gap-2">
        {optionsFor(t).map((o) => (
          <OptionChip key={o.value} label={o.label} multiplier={o.multiplier} on={pick === o.value} aria-pressed={pick === o.value} onClick={() => choose(t, o.value)} className={chipClass} />
        ))}
      </div>
    );
  };

  /** Under a picked market: its stake, what it wins, and a way to drop it. */
  const stakeRow = (p: Prediction) => {
    const label = PREDICTION_LABELS[p.type];
    const min = minFor(p.type);
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2">
        {fixed ? (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            مبلغ <CoinAmount value={fixed} className="text-[15px]" />
            {rules?.setBy && <span>به انتخاب {rules.setBy}</span>}
          </span>
        ) : (
          <>
            <label htmlFor={`stake-${p.id}`} className="sr-only">
              مبلغ {label}
            </label>
            <div className="relative">
              <input
                id={`stake-${p.id}`}
                inputMode="numeric"
                autoComplete="off"
                value={p.stake ? String(p.stake) : ""}
                onChange={(e) => update(p.id, { stake: Number(toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, 5)) || 0 })}
                onBlur={() => p.stake < min && update(p.id, { stake: min })}
                aria-describedby={`stake-min-${p.id}`}
                className="h-9 w-[84px] rounded-sm border border-line-strong bg-surface-2 ps-2.5 pe-7 font-display text-base font-bold outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/60"
              />
              <Coin className="pointer-events-none absolute end-2 top-1/2 size-4 -translate-y-1/2 text-[8px]" />
            </div>
            <div className="flex gap-0.5">
              {STAKE_STEPS.filter((s) => s >= min).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => update(p.id, { stake: s })}
                  aria-pressed={p.stake === s}
                  className={cn(
                    "h-9 rounded-full px-2 font-display text-[13px] font-bold outline-none transition-[transform,color,background-color] duration-150 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    p.stake === s ? "bg-surface-3 text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {formatCoins(s)}
                </button>
              ))}
            </div>
            <span id={`stake-min-${p.id}`} className={cn("sr-only", p.stake < min && "not-sr-only w-full text-xs text-loss")}>
              حداقل {formatCoins(min)}
            </span>
          </>
        )}
        <span className="ms-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          برد <CoinAmount value={winOf(p)} className="text-[15px]" />
        </span>
        <Button variant="ghost" size="icon-sm" className="-me-2 size-9" aria-label={`حذف ${label}`} onClick={() => toggleType(p.type)}>
          <X />
        </Button>
      </div>
    );
  };
  const lowStake = !free && items.some((p) => p.stake < minFor(p.type));
  const overCap = !free && rules?.cap ? total - rules.cap : 0;
  const short = free ? 0 : total - balance;
  const pointsTotal = items.reduce((s, p) => s + pointsOf(p), 0);


  const totals = free ? (
    <p className="text-xs text-muted-foreground">
      اگه همه درست دربیان <span className="font-display text-sm font-bold text-foreground">{formatSigned(pointsTotal)}</span> امتیاز تو جدول چالش
    </p>
  ) : (
    <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        اگه همه درست دربیان <CoinAmount value={wins} className="text-[15px]" />
        {xp > 0 && (
          <>
            • <span className="font-display text-sm font-bold text-foreground">{formatSigned(xp)}</span> {markets ? "XP" : "امتیاز"}
          </>
        )}
      </span>
      <span>
        موجودی {formatCoins(balance)}
        {rules?.cap ? ` • سقف ${formatCoins(rules.cap)}` : ""}
      </span>
    </p>
  );
  const cta = (
    <>
      {overCap > 0 ? (
        <Button size="lg" disabled>
          {formatCoins(overCap)} سکه از سقف بیشتره
        </Button>
      ) : short > 0 ? (
        <Button size="lg" disabled>
          {formatCoins(short)} سکه کم داری
        </Button>
      ) : (
        <Button
          size="lg"
          disabled={lowStake}
          onClick={() => {
            setSlipOpen(false);
            void lockIn();
          }}
          className="justify-between ps-5 pe-4"
        >
          <span>ثبت {formatNumber(items.length)} پیش‌بینی</span>
          {free ? (
            <span className="text-sm font-semibold">بی‌سکه</span>
          ) : (
            <span className="flex items-center gap-1 font-display text-base font-bold">
              {formatCoins(total)}
              <Coin className="size-4 text-[8px]" />
              <span className="sr-only">سکه</span>
            </span>
          )}
        </Button>
      )}
      {short > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          با جایزه‌های جدول رایگان و مأموریت‌ها سکه‌ات دوباره پر میشه.{" "}
          <Link href="/wallet" className="font-semibold text-foreground underline underline-offset-3">
            راه‌های گرفتن سکه
          </Link>
        </p>
      )}
    </>
  );

  return (
    <section aria-labelledby={`pred-${m.id}`} className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`pred-${m.id}`} className="text-[13px] font-medium text-muted-foreground">
          {open ? "پیش‌بینی‌های تو" : "پیش‌بینی‌های قبل از بازی"}
        </h2>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          {m.boost && <BoostBadge />}
          {/* status: draft (dashed) → locked in (soft lime, check) → locked at kickoff (lock) */}
          {!open ? (
            <span className="flex h-6 items-center gap-1 rounded-full bg-surface-3 px-2.5 font-semibold text-foreground">
              <Lock className="size-3" strokeWidth={2.6} aria-hidden="true" />
              قفل شد
            </span>
          ) : locked ? (
            <span className="flex h-6 items-center gap-1 rounded-full border border-primary-line bg-primary-soft px-2.5 font-semibold text-primary">
              <Check className="size-3" strokeWidth={3} aria-hidden="true" />
              ثبت شد
            </span>
          ) : items.length > 0 ? (
            <span className="flex h-6 items-center rounded-full border border-dashed border-line-strong px-2.5 font-semibold">پیش‌نویس</span>
          ) : null}
          {open && (
            <span>
              تا <span className="font-display text-sm font-bold text-foreground">{m.kickoff}</span>
            </span>
          )}
        </span>
      </div>

      {challenge && (
        <p className="text-xs text-muted-foreground">
          {challenge.league}: پیش‌بینی‌ها سکه نمی‌خوان. هر کدوم درست باشه، {formatNumber(CHALLENGE_POINTS.perMultiplier)} برابر ضریبش امتیاز می‌گیری.
        </p>
      )}

      {rules && !challenge && (
        <p className="text-xs text-muted-foreground">
          {rules.league}:{" "}
          {fixed ? (
            <>
              <span className="font-display text-sm font-bold text-live">{formatCoins(fixed)}</span> برای هر پیش‌بینی
              {rules.setBy ? `، به انتخاب ${rules.setBy}` : ""}
            </>
          ) : (
            "مبلغ هر پیش‌بینی با خودت"
          )}
          {rules.cap ? (
            <>
              {" "}
              • سقف <span className="font-display text-sm font-bold text-foreground">{formatCoins(rules.cap)}</span>
            </>
          ) : null}
        </p>
      )}

      {editing && offered("score") && (
        <ScoreBoard home={sides.home} away={sides.away} options={markets?.options.score} value={scoreItem?.pick} onPick={(pick) => choose("score", pick)} />
      )}

      {/* result: the 1 / X / 2 answer itself; one tap picks it, a second tap drops it */}
      {editing && offered("result") && (
        <section aria-labelledby={`result-${m.id}`} className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-surface p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id={`result-${m.id}`} className="font-display text-[17px] leading-none font-bold">
              برد یا مساوی؟
            </h3>
            <span className="text-xs text-muted-foreground">{resultItem ? "دوباره بزنی، برمی‌داره" : "یکی را بزن"}</span>
          </div>
          {optionRow("result", `result-${m.id}`, "min-h-14")}
        </section>
      )}

      {/* more: goals, corners, cards, penalty; folded until you open it or have one picked */}
      {editing && more.length > 0 && (
        <details open={moreCount > 0} className="group overflow-hidden rounded-2xl border border-line-strong bg-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 outline-none hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[17px] leading-none font-bold">پیش‌بینی‌های بیشتر</span>
              <span className="mt-1.5 block truncate text-xs text-muted-foreground">{more.map((t) => PREDICTION_LABELS[t]).join("، ")}</span>
            </span>
            {moreCount > 0 && (
              <span className="flex h-6 shrink-0 items-center rounded-full border border-primary-line bg-primary-soft px-2.5 text-xs font-semibold text-primary">
                {formatNumber(moreCount)} انتخاب
              </span>
            )}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <ul className="border-t border-line">
            {more.map((t) => {
              const item = items.find((p) => p.type === t);
              return (
                <li key={t} className="flex flex-col gap-2.5 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
                  <span id={`m-${t}-${m.id}`} className="flex items-center gap-2 text-[15px] font-semibold">
                    <TypeIcon type={t} className={item ? "text-primary" : "text-muted-foreground"} />
                    {PREDICTION_LABELS[t]}
                  </span>
                  {optionRow(t, `m-${t}-${m.id}`)}
                </li>
              );
            })}
          </ul>
        </details>
      )}

      {/* read back: what you locked, and after kickoff whether it came in */}
      {!editing &&
        (items.length > 0 ? (
          <Card className="overflow-hidden">
            <ul>
              {items.map((p) => (
                <li key={p.id} className="flex items-center gap-2.5 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
                  <TypeIcon type={p.type} className="text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate text-[15px] font-semibold", p.result === "wrong" && "text-muted-foreground")}>{predictionSummary(p, m.home, m.away)}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{free ? `درست باشه، ${formatNumber(pointsOf(p))} امتیاز` : `${formatCoins(p.stake)} سکه شرط`}</p>
                  </div>
                  {free && p.result === "right" ? (
                    <span className="flex flex-col items-end gap-0.5">
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        درست
                      </span>
                      <span className="font-display text-[15px] font-bold text-primary">{formatSigned(pointsOf(p))}</span>
                    </span>
                  ) : free && !p.result ? null : p.result === "right" ? (
                    <span className="flex flex-col items-end gap-0.5">
                      <span className="flex items-center gap-1 text-xs font-semibold text-primary">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                        درست
                      </span>
                      <CoinAmount value={winOf(p)} signed className="text-[15px]" />
                    </span>
                  ) : p.result === "wrong" ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-loss">
                      <X className="size-3.5" strokeWidth={3} aria-hidden="true" />
                      غلط
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      برد <CoinAmount value={winOf(p)} className="text-[15px]" />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <p className="rounded-xl border border-dashed border-line-strong px-4 py-5 text-center text-sm text-muted-foreground">روی این بازی پیش‌بینی‌ای نداری.</p>
        ))}

      {/* the slip bar: totals and the one action, pinned to the bottom while you build */}
      <div
        aria-live="polite"
        className={cn("flex flex-col gap-2.5", editing && items.length > 0 && "sticky bottom-0 z-10 -mx-5 border-t border-line-strong bg-background px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]")}
      >
        {open && locked && items.length > 0 && totals}
        {editing && items.length > 0 && free && (
          <>
            {totals}
            {cta}
          </>
        )}
        {editing && items.length > 0 && !free && (
          <>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSlipOpen(true)}
              className="flex min-h-11 items-center gap-2.5 rounded-md text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-3 font-display text-sm font-bold">{formatNumber(items.length)}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold">برگهٔ پیش‌بینی</span>
                <span className="block truncate text-xs text-muted-foreground">مبلغ هر کدوم را اینجا عوض کن</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                برد <CoinAmount value={wins} className="text-[15px]" />
              </span>
              <ChevronUp className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </button>
            {cta}
          </>
        )}

        {open && locked && justLocked && (
          <div role="status" className="animate-in-up flex items-center gap-3 rounded-xl border border-primary-line bg-primary-soft px-4 py-3">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 text-primary">
              <circle cx="12" cy="12" r="11" fill="currentColor" opacity=".18" />
              <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="animate-draw [stroke-dasharray:1]" pathLength={1} />
            </svg>
            <p className="text-sm">
              <span className="font-semibold text-primary">
                {formatNumber(items.length)} پیش‌بینی ثبت شد.
              </span>{" "}
              <span className="text-muted-foreground">تا {m.kickoff} می‌تونی عوضشون کنی.</span>
            </p>
          </div>
        )}
        {saveFailed && (
          <p role="alert" className="text-center text-xs text-muted-foreground">
            پیش‌بینی‌هات ثبت نشد. دوباره امتحان کن.
          </p>
        )}
        <SyncStatus entry={sending} onRetry={() => sendKey && void outbox.getState().retry(sendKey)} />

        {open && locked && (
          <Button variant="secondary" size="lg" onClick={edit}>
            <Pencil aria-hidden="true" />
            ویرایش پیش‌بینی‌ها
          </Button>
        )}
      </div>

      {/* the slip: every pick with its stake, and the same one action */}
      <Dialog open={slipOpen && editing && items.length > 0} onOpenChange={setSlipOpen}>
        <DialogContent>
          <DialogHeader className="pe-10">
            <DialogTitle>برگهٔ پیش‌بینی</DialogTitle>
            <DialogDescription>برای هر پیش‌بینی چقدر سکه می‌ذاری؟</DialogDescription>
          </DialogHeader>
          <Card className="overflow-hidden">
            <ul>
              {items.map((p) => {
                const q = quote(p);
                return (
                  <li key={p.id} className="flex flex-col gap-2.5 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
                    <div className="flex items-center gap-2.5">
                      <TypeIcon type={p.type} className="text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{predictionSummary(p, m.home, m.away)}</span>
                      {q && <span className="font-display text-sm font-bold text-live">{formatTimes(q.multiplier)}</span>}
                    </div>
                    {stakeRow(p)}
                  </li>
                );
              })}
            </ul>
          </Card>
          {totals}
          {cta}
        </DialogContent>
      </Dialog>
    </section>
  );
}

/** "Saved" is never in doubt; this only says whether the server has it yet. */
function SyncStatus({ entry, onRetry }: { entry: OutboxEntry | undefined; onRetry: () => void }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {entry?.status === "sending" && <p className="text-shimmer text-center text-xs">ذخیره شد • داریم می‌فرستیمش</p>}
      {entry?.status === "failed" && (
        <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          روی همین گوشی ذخیره شده، ولی هنوز نرفته.
          <Button variant="secondary" size="sm" className="h-8 rounded-sm px-3" onClick={onRetry}>
            دوباره
          </Button>
        </p>
      )}
    </div>
  );
}
