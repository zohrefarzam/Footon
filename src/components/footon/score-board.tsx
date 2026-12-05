"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import type { Team } from "@/lib/mock-data";
import { parseScore } from "@/lib/predictions";
import { formatNumber, formatTimes } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ScoreOption = { pick: string; multiplier?: number; points?: number };

/** Scores each column shows before "All scores". */
const SHOWN = 4;
/** Without server prices: every score up to 3–3. */
const DEFAULT: ScoreOption[] = Array.from({ length: 16 }, (_, i) => ({ pick: `${Math.floor(i / 4)}-${i % 4}` }));

const goals = (o: ScoreOption) => parseScore(o.pick)!.reduce((s, n) => s + n, 0);
/** Most likely first: the lowest multiplier, or the fewest goals when unpriced. */
const byLikely = (a: ScoreOption, b: ScoreOption) => (a.multiplier ?? goals(a)) - (b.multiplier ?? goals(b)) || goals(a) - goals(b);

/**
 * The exact-score market as a sportsbook board: home wins · draws · away wins,
 * the most likely scores of each with their coin multiplier, the rest behind
 * "All scores". One tap picks a score, a second tap drops it.
 */
export function ScoreBoard({
  home,
  away,
  options = DEFAULT,
  value,
  onPick,
}: {
  home: Team;
  away: Team;
  options?: ScoreOption[];
  /** The picked score ("2-1"), if any. */
  value?: string;
  onPick: (pick: string) => void;
}) {
  const [all, setAll] = useState(false);
  const scored = options.flatMap((o) => {
    const s = parseScore(o.pick);
    return s ? [{ ...o, h: s[0], a: s[1] }] : [];
  });
  const cols = [
    { key: "home", title: home.name, scores: scored.filter((o) => o.h > o.a) },
    { key: "draw", title: "مساوی", scores: scored.filter((o) => o.h === o.a) },
    { key: "away", title: away.name, scores: scored.filter((o) => o.h < o.a) },
  ].map((c) => {
    const sorted = c.scores.toSorted(byLikely);
    // your pick stays in view when the board is folded
    return { ...c, shown: all ? sorted : sorted.filter((o, i) => i < SHOWN || o.pick === value) };
  });
  const hidden = scored.length - cols.reduce((s, c) => s + c.shown.length, 0);
  const picked = scored.find((o) => o.pick === value);

  return (
    <section aria-labelledby="score-board" className="relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl border border-line-strong bg-surface p-4 floodlight">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="score-board" className="font-display text-[17px] leading-none font-bold">
          نتیجهٔ دقیق
        </h3>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {picked?.multiplier !== undefined ? (
            <>
              <span className="font-display text-sm font-bold text-live">{formatTimes(picked.multiplier)}</span>
              {picked.points !== undefined && (
                <>
                  {" "}• <span className="font-display text-sm font-bold text-foreground">{formatNumber(picked.points)}</span> XP
                </>
              )}
            </>
          ) : picked ? (
            "دوباره بزنی، برمی‌داره"
          ) : (
            "یکی را بزن"
          )}
        </span>
      </div>

      <div className="grid grid-cols-3 items-start gap-2">
        {cols.map((c) => (
          <div key={c.key} role="group" aria-labelledby={`score-col-${c.key}`} className="flex min-w-0 flex-col gap-1.5">
            <span id={`score-col-${c.key}`} className="truncate pb-0.5 text-center text-xs font-semibold text-muted-foreground">
              {c.key === "draw" ? c.title : `برد ${c.title}`}
            </span>
            {c.shown.map((o) => {
              const on = o.pick === value;
              return (
                <button
                  key={o.pick}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${home.name} ${formatNumber(o.h)}، ${away.name} ${formatNumber(o.a)}${o.multiplier !== undefined ? `، ضریب ${formatTimes(o.multiplier)}` : ""}`}
                  onClick={() => onPick(o.pick)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center rounded-sm border outline-none transition-[transform,background-color,border-color,color] duration-150 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                    on ? "border-primary-line bg-primary-soft text-primary" : "border-line-strong bg-surface-2 text-foreground hover:bg-surface-3",
                  )}
                >
                  {/* home first (right), as separate items so the pair never reads as one number */}
                  <span className="flex items-center gap-1 font-display text-[17px] leading-none font-bold" aria-hidden="true">
                    <span>{formatNumber(o.h)}</span>
                    <span className={on ? "text-primary" : "text-dim-strong"}>-</span>
                    <span>{formatNumber(o.a)}</span>
                  </span>
                  {o.multiplier !== undefined && (
                    <span aria-hidden="true" className={cn("mt-1 font-display text-xs leading-none font-bold", on ? "text-primary" : "text-live")}>
                      {formatTimes(o.multiplier)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {(hidden > 0 || all) && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((x) => !x)}
          className="flex h-11 items-center justify-center gap-1.5 rounded-sm text-[13px] font-semibold text-muted-foreground outline-none transition-[color] duration-150 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {all ? "کمتر" : `همهٔ نتیجه‌ها (${formatNumber(hidden)} تای دیگه)`}
          <ChevronDown className={cn("size-4 transition-transform duration-200", all && "rotate-180")} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
