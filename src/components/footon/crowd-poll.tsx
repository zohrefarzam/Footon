"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { Card } from "@/components/ui/card";
import type { Team } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { TeamCrest } from "./team-crest";
import { formatNumber, formatPercent } from "@/lib/format";

type Pick = "home" | "draw" | "away";

/**
 * "Who wins?" one-tap poll (the FotMob pattern): three choices, and the crowd's
 * split is hidden until you vote, so you call it before you see it. After the
 * vote each choice fills to its share; yours is soft-lime ("this is you").
 * Free and coin-less: it is the warm-up call, not a stake. Voting closes at
 * kickoff (`closed`): from then on it only shows how the crowd called it.
 */
export function CrowdPoll({
  home,
  away,
  crowd,
  myPick,
  onVote,
  closed = false,
  className,
}: {
  home: Team;
  away: Team;
  crowd: { home: number; draw: number; away: number; votes: number };
  /** Backend: your pick as the server (or its cache) has it. With `onVote` set, this is the only source of the pick. */
  myPick?: Pick | null;
  /** Backend: sends the vote; resolves false when it didn't stick. */
  onVote?: (pick: Pick) => Promise<boolean>;
  /** The match has kicked off: no more votes, the split shows. */
  closed?: boolean;
  className?: string;
}) {
  const [local, setLocal] = useState<Pick | null>(null);
  const [failed, setFailed] = useState(false);
  const reduce = useReducedMotion();
  const controlled = !!onVote;
  const pick = controlled ? (myPick ?? null) : local;
  const votes = crowd.votes + (!controlled && local ? 1 : 0);
  const reveal = !!pick || closed;

  const options: { id: Pick; label: string; team?: Team }[] = [
    { id: "home", label: home.name, team: home },
    { id: "draw", label: "مساوی" },
    { id: "away", label: away.name, team: away },
  ];

  const vote = async (id: Pick) => {
    setFailed(false);
    if (!onVote) return setLocal(id);
    if (!(await onVote(id))) setFailed(true);
  };

  return (
    <Card className={cn("gap-3 p-4", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-semibold">کی می‌برد؟</h3>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {closed && <span>رأی‌گیری بسته شد • </span>}
          <span className="font-display text-sm font-bold text-foreground">{formatNumber(votes)}</span> رأی
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2" role="group" aria-label="کی می‌برد؟">
        {options.map((o) => {
          const on = pick === o.id;
          const share = crowd[o.id];
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              disabled={reveal}
              aria-label={reveal ? `${o.label}، ${formatPercent(share)}${on ? "، انتخاب تو" : ""}` : o.label}
              onClick={() => vote(o.id)}
              className={cn(
                "relative flex h-12 items-center justify-center gap-2 overflow-hidden rounded-md border text-sm font-semibold outline-none",
                "transition-[transform,border-color,color] duration-200 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:active:scale-100",
                on ? "border-primary-line text-primary" : "border-line-strong text-foreground",
                reveal && !on && "text-muted-foreground",
              )}
            >
              {reveal && (
                <motion.span
                  aria-hidden="true"
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: share / 100 }}
                  transition={{ type: "spring", stiffness: 140, damping: 22 }}
                  className={cn("absolute inset-0 origin-left rtl:origin-right", on ? "bg-primary-soft" : "bg-line-strong")}
                />
              )}
              <span className="relative flex items-center gap-2">
                {o.team ? <TeamCrest code={o.team.code} colors={o.team.colors} logo={o.team.logo} size="xs" /> : null}
                {reveal ? (
                  <span className="font-display text-lg font-bold">{formatPercent(share)}</span>
                ) : o.team ? (
                  <span className="font-display text-[15px] tracking-wide">{o.team.code}</span>
                ) : (
                  o.label
                )}
              </span>
            </button>
          );
        })}
      </div>
      {failed && (
        <p role="status" className="text-xs text-muted-foreground">
          رأیت ثبت نشد. یه بار دیگه بزن.
        </p>
      )}
    </Card>
  );
}
