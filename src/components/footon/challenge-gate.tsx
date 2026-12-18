"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardRow } from "@/components/ui/card";
import { formatCoins } from "@/lib/economy";
import type { ChallengeRules } from "@/lib/mock-data";
import { Coin, CoinAmount } from "./coin";
import { formatNumber } from "@/lib/format";

type Props = {
  league: string;
  from: { name: string; initial: string };
  entry: number;
  players: number;
  rules: ChallengeRules;
  /** Backend challenges: picks cost no coins (they score points). */
  picksFree?: boolean;
  kickoff?: string;
  pool: string;
  balance: number;
  /** Backend: joins for real. Resolves false when it didn't work (the gate stays on the invite). */
  onAccept?: () => Promise<boolean>;
  /** What opens once you accept: the prediction builder. */
  children: React.ReactNode;
};

/**
 * An invite on its challenge page: the rules up front (entry, stake per
 * prediction, cap, pool), lime Accept + secondary Decline. Accepting reveals
 * the predictions right here, so the next step is always on screen.
 */
export function ChallengeGate({ league, from, entry, players, rules, picksFree, kickoff, pool, balance, onAccept, children }: Props) {
  const [state, setState] = useState<"pending" | "accepted" | "declined">("pending");
  const reduce = useReducedMotion();
  const short = entry - balance;
  const fade = {
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: reduce ? 0 : 0.25 },
  } as const;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {state === "pending" && (
        <motion.div key="pending" {...fade} className="flex flex-col gap-3">
          <Card className="overflow-hidden">
            <div className="flex items-center gap-3 px-4 pt-4 pb-3">
              <Avatar>
                <AvatarFallback>{from.initial}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold">
                  {from.name} <span className="font-normal text-muted-foreground">دعوتت کرده به</span> {league}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatNumber(players)} نفر • تا شروع بازی جواب بده{kickoff ? `، ${kickoff}` : ""}
                </p>
              </div>
            </div>
            <dl>
              {[
                { k: "ورودی", v: <CoinAmount value={entry} className="text-base" /> },
                {
                  k: "هر پیش‌بینی",
                  v:
                    picksFree ? (
                      <span className="text-sm font-semibold">بی‌سکه</span>
                    ) : rules.stake === "free" ? (
                      <span className="text-sm font-semibold">مبلغ با خودت</span>
                    ) : (
                      <CoinAmount value={rules.stake.fixed} className="text-base" />
                    ),
                },
                ...(rules.cap ? [{ k: "بیشترین شرط تو", v: <CoinAmount value={rules.cap} className="text-base" /> }] : []),
                { k: "صندوق", v: <span className="text-sm font-semibold">{pool}</span> },
              ].map((r) => (
                <CardRow key={r.k} className="py-3">
                  <dt className="flex-1 text-sm text-muted-foreground">{r.k}</dt>
                  <dd>{r.v}</dd>
                </CardRow>
              ))}
            </dl>
          </Card>

          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={() => setState("declined")}>
              رد کردن
            </Button>
            {short > 0 ? (
              <Button size="lg" className="min-w-0 flex-1" disabled>
                {formatCoins(short)} سکه کم داری
              </Button>
            ) : (
              <Button size="lg" className="min-w-0 flex-1 justify-between ps-5 pe-4" onClick={async () => {
                  if (!onAccept || (await onAccept())) setState("accepted");
                }}>
                قبول
                <span className="flex items-center gap-1 font-display text-base font-bold">
                  {formatCoins(entry)}
                  <Coin className="size-4 text-[8px]" />
                  <span className="sr-only">سکه ورودی</span>
                </span>
              </Button>
            )}
          </div>
          {short > 0 && (
            <p className="text-center text-xs text-muted-foreground">
              <Link href="/wallet" className="font-semibold text-foreground underline underline-offset-3">
                راه‌های گرفتن سکه
              </Link>
            </p>
          )}
        </motion.div>
      )}

      {state === "accepted" && (
        <motion.div key="accepted" {...fade} className="flex flex-col gap-[18px]">
          <p aria-live="polite" className="flex items-center gap-2.5 rounded-xl border border-primary-line bg-primary-soft px-4 py-3 text-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <motion.path
                d="M5 12.5l4.5 4.5L19 7"
                stroke="var(--primary)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: reduce ? 1 : 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }}
              />
            </svg>
            <span>
              <span className="font-semibold">عضو {league} شدی.</span> حالا پیش‌بینی‌هایت را ثبت کن.
            </span>
          </p>
          {children}
        </motion.div>
      )}

      {state === "declined" && (
        <motion.div key="declined" {...fade} aria-live="polite" className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-4 py-3">
          <p className="flex-1 text-sm text-muted-foreground">دعوت {from.name} را رد کردی</p>
          <Button variant="ghost" size="sm" className="h-9" onClick={() => setState("pending")}>
            برگردان
          </Button>
          <Button asChild variant="secondary" size="sm" className="h-9">
            <Link href="/challenges">چالش‌ها</Link>
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
