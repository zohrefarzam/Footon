"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { TeamCrest } from "@/components/footon/team-crest";
import { Card } from "@/components/ui/card";
import { hueOf, useCrestColor } from "@/lib/crest-color";
import type { H2HMeeting, Match, Team } from "@/lib/mock-data";
import { jalaliDate } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

/** Meetings shown before «همهٔ دیدارها». */
const FIRST = 3;

/**
 * Each side's colour: its club colour read from its crest (kit colours are a club's identity), so
 * Brentford reads red and a black-and-white club light. Until a crest is read, or when it can't be,
 * or when both clubs come out alike, the `side-home` / `side-away` tokens stand in. They're set as
 * CSS variables on the card, so every `*-side-*` class inside picks them up.
 */
function useSideColors(home: Team, away: Team) {
  const h = useCrestColor(home.logo);
  const a = useCrestColor(away.logo);
  const hh = hueOf(h);
  const ah = hueOf(a);
  const dist = hh === null || ah === null ? null : Math.min(Math.abs(hh - ah), 360 - Math.abs(hh - ah));
  // two neutrals, or two hues closer than 40°, can't be told apart: the visitor keeps the token colour
  const alike = !!h && !!a && (dist === null ? hh === ah : dist < 40);
  return {
    ...(h ? { "--side-home": h } : {}),
    ...(a && !alike ? { "--side-away": a } : {}),
  } as React.CSSProperties;
}

function MeetingRow({ g }: { g: H2HMeeting }) {
  const [hg, ag] = g.score;
  // which of *this* match's sides won that game: its colour goes on the score chip
  const winner = hg === ag ? null : (hg > ag) === g.homeIsOurs ? "home" : "away";
  const name = (t: string, won: boolean) => <span className={cn("min-w-0 flex-1 truncate text-sm", won ? "font-bold text-foreground" : "text-muted-foreground")}>{t}</span>;
  return (
    <li className="flex flex-col gap-1 border-t border-line px-4 py-2.5">
      <span className="text-[11px] text-muted-foreground">{jalaliDate(new Date(g.at))}</span>
      <span className="flex items-center gap-3">
        {name(g.home, hg > ag)}
        <span
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-display text-[15px] font-bold",
            winner === "home" && "border-side-home/40 bg-side-home/15 text-side-home",
            winner === "away" && "border-side-away/40 bg-side-away/15 text-side-away",
            !winner && "border-line-strong bg-surface-3 text-foreground",
          )}
          aria-label={`${g.home} ${formatNumber(hg)}، ${g.away} ${formatNumber(ag)}`}
        >
          <span aria-hidden="true">{formatNumber(hg)}</span>
          <span aria-hidden="true" className="opacity-60">
            :
          </span>
          <span aria-hidden="true">{formatNumber(ag)}</span>
        </span>
        <span className="flex min-w-0 flex-1 justify-end text-end">{name(g.away, ag > hg)}</span>
      </span>
    </li>
  );
}

/**
 * Last meetings: each side's win count under its ringed crest and its share of the bar, in its club colour;
 * draws neutral. Under it the games themselves (backend), newest first: the latest three, the rest folded
 * behind «همهٔ دیدارها». The winner's name is bold and the score chip takes the winner's colour.
 */
export function HeadToHead({ h2h, home, away }: { h2h: NonNullable<Match["h2h"]>; home: Team; away: Team }) {
  const [open, setOpen] = useState(false);
  const style = useSideColors(home, away);
  const total = h2h.won + h2h.drawn + h2h.lost;
  const meetings = h2h.meetings ?? [];
  const shown = open ? meetings : meetings.slice(0, FIRST);
  const more = meetings.length - FIRST;
  const sides = [
    { n: h2h.won, label: `برد ${home.name}`, team: home, text: "text-side-home", bar: "bg-side-home", ring: "ring-side-home" },
    { n: h2h.drawn, label: "مساوی", text: "text-foreground", bar: "bg-dim-strong" },
    { n: h2h.lost, label: `برد ${away.name}`, team: away, text: "text-side-away", bar: "bg-side-away", ring: "ring-side-away" },
  ];
  return (
    <Card className="gap-3 overflow-hidden p-4" style={style}>
      <h3 className="text-[13px] font-medium text-muted-foreground">{formatNumber(total)} دیدار اخیر</h3>
      <dl className="grid grid-cols-3 items-end text-center">
        {sides.map((c) => (
          <div key={c.label} className="flex flex-col-reverse items-center gap-1">
            <dt className="line-clamp-2 text-xs text-muted-foreground">{c.label}</dt>
            <dd className={cn("font-display text-[28px] leading-none font-bold transition-colors duration-300", c.text)}>{formatNumber(c.n)}</dd>
            {c.team && (
              <span aria-hidden="true" className={cn("mb-1 inline-flex rounded-full ring-2 ring-offset-2 ring-offset-surface", c.ring)}>
                <TeamCrest code={c.team.code} colors={c.team.colors} logo={c.team.logo} size="xs" />
              </span>
            )}
          </div>
        ))}
      </dl>
      {total > 0 && (
        <div className="flex h-2 gap-[3px]" aria-hidden="true">
          {sides
            .filter((c) => c.n > 0)
            .map((c) => (
              <span key={c.label} className={cn("rounded-full transition-colors duration-300", c.bar)} style={{ width: `${(c.n / total) * 100}%` }} />
            ))}
        </div>
      )}
      {meetings.length > 0 && (
        <div className="-mx-4 -mb-4 mt-1">
          <ol id="h2h-meetings" aria-label="دیدارهای اخیر">
            {shown.map((g) => (
              <MeetingRow key={g.at} g={g} />
            ))}
          </ol>
          {more > 0 && (
            <button
              type="button"
              aria-expanded={open}
              aria-controls="h2h-meetings"
              onClick={() => setOpen((o) => !o)}
              className="flex h-11 w-full items-center justify-center gap-1.5 border-t border-line text-[13px] font-semibold text-muted-foreground outline-none transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 focus-visible:ring-inset"
            >
              {open ? "کمتر" : `همهٔ دیدارها (${formatNumber(meetings.length)})`}
              <ChevronDown className={cn("size-4 transition-transform duration-200 ease-out-soft", open && "rotate-180")} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
