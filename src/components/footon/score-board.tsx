"use client";

import { useState } from "react";
import { Check, ChevronLeft } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { TeamCrest } from "@/components/footon/team-crest";
import type { Team } from "@/lib/mock-data";
import { parseScore } from "@/lib/predictions";
import { formatNumber, formatTimes } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ScoreOption = { pick: string; multiplier?: number; points?: number };

/** Scores each column shows on the card; the rest live in the "All scores" sheet. */
const SHOWN = 4;
/** Without server prices: every score up to 3–3. */
const DEFAULT: ScoreOption[] = Array.from({ length: 16 }, (_, i) => ({ pick: `${Math.floor(i / 4)}-${i % 4}` }));

const goals = (o: ScoreOption) => parseScore(o.pick)!.reduce((s, n) => s + n, 0);
/** Most likely first: the lowest multiplier, or the fewest goals when unpriced. */
const byLikely = (a: ScoreOption, b: ScoreOption) => (a.multiplier ?? goals(a)) - (b.multiplier ?? goals(b)) || goals(a) - goals(b);

/**
 * The exact-score market as a sportsbook board: home wins · draws · away wins,
 * the most likely scores of each with their coin multiplier. The card never
 * grows: the rest open in a bottom sheet with every score, and picking one
 * closes it. One tap picks a score, a second tap drops it.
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
  const [open, setOpen] = useState(false);
  const scored = options.flatMap((o) => {
    const s = parseScore(o.pick);
    return s ? [{ ...o, h: s[0], a: s[1] }] : [];
  });
  const cols = [
    { key: "home", team: home, title: home.name, scores: scored.filter((o) => o.h > o.a) },
    { key: "draw", team: undefined, title: "مساوی", scores: scored.filter((o) => o.h === o.a) },
    { key: "away", team: away, title: away.name, scores: scored.filter((o) => o.h < o.a) },
  ].map((c) => {
    const sorted = c.scores.toSorted(byLikely);
    // your pick stays on the card even when it is a long shot
    return { ...c, sorted, shown: sorted.filter((o, i) => i < SHOWN || o.pick === value) };
  });
  const hidden = scored.length - cols.reduce((s, c) => s + c.shown.length, 0);
  const picked = scored.find((o) => o.pick === value);

  return (
    <section aria-labelledby="score-board" className="relative isolate flex flex-col gap-3 overflow-hidden rounded-2xl border border-line-strong bg-surface p-4 floodlight">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id="score-board" className="font-display text-[17px] leading-none font-bold">
          نتیجهٔ دقیق
        </h3>
        <span className="flex items-baseline gap-1.5 text-xs text-muted-foreground" aria-live="polite">
          {picked?.multiplier !== undefined ? (
            <>
              <span>ضریب</span>
              <span className="font-display text-[15px] font-bold text-live">{formatTimes(picked.multiplier)}</span>
              {picked.points !== undefined && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="font-display text-[15px] font-bold text-foreground">{formatNumber(picked.points)}</span>
                  <span lang="en" dir="ltr">XP</span>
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

      {picked && <PickReadback home={home} away={away} h={picked.h} a={picked.a} />}
      <SideKey home={home} away={away} />
      <Columns cols={cols.map((c) => ({ ...c, list: c.shown }))} home={home} away={away} value={value} onPick={onPick} />

      {hidden > 0 && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="-mx-4 -mb-4 flex h-12 items-center justify-between gap-1.5 border-t border-line px-4 text-[13px] font-semibold text-muted-foreground outline-none transition-[color,background-color] duration-150 hover:bg-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60"
        >
          <span>همهٔ نتیجه‌ها</span>
          <span className="flex items-center gap-1">
            {formatNumber(hidden)} تای دیگه
            <ChevronLeft className="size-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
          </span>
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>همهٔ نتیجه‌ها</DialogTitle>
          <DialogDescription>هرکدوم را بزنی انتخاب میشه و این صفحه بسته میشه.</DialogDescription>
          <div className="-mx-1 mt-2 max-h-[62dvh] overflow-y-auto overscroll-contain px-1 pb-2">
            <SideKey home={home} away={away} />
            <Columns
              cols={cols.map((c) => ({ ...c, list: c.sorted }))}
              home={home}
              away={away}
              value={value}
              onPick={(pick) => {
                onPick(pick);
                setOpen(false);
              }}
              stickyHead
            />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

type Col = { key: string; team?: Team; title: string; list: (ScoreOption & { h: number; a: number })[] };

/** The three columns (home wins · draws · away wins) of score chips; used by the card and by the sheet. */
function Columns({
  cols,
  home,
  away,
  value,
  onPick,
  stickyHead,
}: {
  cols: Col[];
  home: Team;
  away: Team;
  value?: string;
  onPick: (pick: string) => void;
  stickyHead?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 items-start gap-2">
      {cols.map((c) => (
        <div key={c.key} role="group" aria-labelledby={`score-col-${c.key}${stickyHead ? "-all" : ""}`} className="flex min-w-0 flex-col gap-2">
          <div className={cn("flex flex-col items-center gap-1 border-b border-line pb-2", stickyHead && "sticky top-0 z-10 bg-surface-2/95 pt-1")}>
            {c.team ? (
              <TeamCrest code={c.team.code} colors={c.team.colors} logo={c.team.logo} size="xs" />
            ) : (
              <span className="flex size-5 items-center justify-center font-display text-base leading-none font-bold text-dim-strong" aria-hidden="true">
                =
              </span>
            )}
            <span id={`score-col-${c.key}${stickyHead ? "-all" : ""}`} className="w-full truncate text-center text-xs font-semibold text-muted-foreground">
              {c.key === "draw" ? c.title : `برد ${c.title}`}
            </span>
          </div>
          {c.list.map((o) => {
            const on = o.pick === value;
            return (
              <button
                key={o.pick}
                type="button"
                aria-pressed={on}
                aria-label={`${home.name} ${formatNumber(o.h)}، ${away.name} ${formatNumber(o.a)}${o.multiplier !== undefined ? `، ضریب ${formatTimes(o.multiplier)}` : ""}`}
                onClick={() => onPick(o.pick)}
                className={cn(
                  "relative flex h-[52px] flex-col items-center justify-center rounded-sm border outline-none transition-[transform,background-color,border-color,color] duration-150 ease-spring active:scale-95 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  on ? "border-primary-line bg-primary-soft text-primary" : "border-line-strong bg-surface-2 text-foreground hover:bg-surface-3",
                )}
              >
                {/* home first (right), as separate items so the pair never reads as one number */}
                <span className="flex items-center gap-1 font-display text-[18px] leading-none font-bold" aria-hidden="true">
                  {/* the side that wins is full strength, the other one steps back; a draw keeps both */}
                  <span className={o.h < o.a ? "opacity-50" : undefined}>{formatNumber(o.h)}</span>
                  <span className={on ? "text-primary" : "text-dim-strong"}>-</span>
                  <span className={o.a < o.h ? "opacity-50" : undefined}>{formatNumber(o.a)}</span>
                </span>
                {on && <Check className="absolute end-1.5 top-1.5 size-3" strokeWidth={3} aria-hidden="true" />}
                {o.multiplier !== undefined && (
                  <span aria-hidden="true" className={cn("mt-1.5 font-display text-xs leading-none font-bold", on ? "text-primary" : "text-live")}>
                    {formatTimes(o.multiplier)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** A crest and a name that may be long: the name truncates, the crest never shrinks. */
function SideTag({ team }: { team: Team }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <TeamCrest code={team.code} colors={team.colors} logo={team.logo} size="xs" />
      <span className="truncate text-xs font-semibold text-foreground/90">{team.name}</span>
    </span>
  );
}

/**
 * The key for every chip: «home – away», in the same order the chips read.
 * Home is on the start (right) side like the scoreboard above, away on the end.
 */
function SideKey({ home, away }: { home: Team; away: Team }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-sm bg-surface-2/70 px-3 py-2" role="note">
      <SideTag team={home} />
      <span className="shrink-0 text-xs text-muted-foreground" aria-hidden="true">
        گل‌ها
      </span>
      <SideTag team={away} />
      <span className="sr-only">عدد اول گل‌های {home.name}، عدد دوم گل‌های {away.name}</span>
    </div>
  );
}

/** Your pick spelled out with the teams, so «۲ – ۱» is never left to interpretation. */
function PickReadback({ home, away, h, a }: { home: Team; away: Team; h: number; a: number }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-sm border border-primary-line bg-primary-soft px-3 py-2 text-primary" aria-hidden="true">
      <span className="flex min-w-0 items-center gap-1.5">
        <TeamCrest code={home.code} colors={home.colors} logo={home.logo} size="xs" />
        <span className="truncate text-xs font-semibold">{home.name}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 font-display text-lg leading-none font-bold">
        <span>{formatNumber(h)}</span>
        <span className="text-primary/60">-</span>
        <span>{formatNumber(a)}</span>
      </span>
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="truncate text-xs font-semibold">{away.name}</span>
        <TeamCrest code={away.code} colors={away.colors} logo={away.logo} size="xs" />
      </span>
    </div>
  );
}
