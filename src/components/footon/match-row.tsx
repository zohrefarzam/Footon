import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { HOT_STREAK, type Match } from "@/lib/mock-data";
import { LiveDot } from "./live";
import { StreakFlame } from "./streak";
import { TeamCrest } from "./team-crest";
import { formatBoost, formatMinute, formatNumber, formatSigned } from "@/lib/format";
import { matchWhen } from "@/lib/dates";

/**
 * One-line fixture row, scoreboard style, inside a divided list Card (~60px):
 *   home name + shield • score or kickoff • shield + away name • marker
 * Under the score: amber live minute, the day for fixtures (with an amber "2x"
 * on big matches), FT for results. The
 * centre box is amber-soft while live. The end column is yours: points in lime and
 * an amber flame for a hot streak (or calls made, before kickoff), else a chevron.
 * Names fall back to 3-letter codes on narrow screens.
 */
export function MatchRow({
  match,
  href,
  showBoost = true,
  className,
}: {
  match: Match;
  href?: string;
  /** Off where every row is a big match and the section header already says so (Home's big fixtures). */
  showBoost?: boolean;
  className?: string;
}) {
  const live = match.status === "live";
  const done = match.status === "finished";
  const upcoming = match.status === "upcoming";
  const you = match.you;
  const hot = !!you && you.streak >= HOT_STREAK;
  const [h, a] = match.score ?? [0, 0];
  const lost = (i: 0 | 1) => done && h !== a && (i === 0 ? h < a : a < h);

  const status = live ? `زنده، دقیقهٔ ${formatNumber(match.minute ?? 0)}` : done ? "پایان بازی" : matchWhen(match);
  const label = `${match.home.name} ${live || done ? `${formatNumber(h)}، ${match.away.name} ${formatNumber(a)}` : `- ${match.away.name}`}، ${status}${
    match.league ? `، در لیگ تو ${match.league}` : ""
  }${match.boost ? `، بازی بزرگ، بردها ${formatNumber(match.boost)} برابر` : ""}${you ? (upcoming ? `، ${formatNumber(you.calls)} پیش‌بینی کرده‌ای` : `، ${formatNumber(you.points)} امتیاز گرفتی${hot ? `، ${formatNumber(you.streak)} پشت سر هم` : ""}`) : ""}`;

  const team = (i: 0 | 1) => {
    const t = i === 0 ? match.home : match.away;
    return (
      <span className={cn("flex min-w-0 items-center gap-2", i === 0 ? "flex-row-reverse text-start" : "text-end")}>
        <TeamCrest code={t.code} colors={t.colors} logo={t.logo} size="xs" className="shrink-0" />
        <span className={cn("min-w-0 flex-1 line-clamp-2 text-[13px] leading-snug font-semibold", lost(i) && "text-muted-foreground")}>
          <span className="max-[359px]:hidden">{t.name}</span>
          <span className="font-display text-[15px] tracking-wide min-[360px]:hidden">{t.code}</span>
        </span>
      </span>
    );
  };

  const body = (
    <>
      {/* start edge: the boost tag on big matches (balances the "you" column on the end edge) */}
      <span className="flex justify-center">
        {showBoost && match.boost && !done && (
          <span className="rounded-full bg-live-soft px-1.5 py-0.5 font-display text-xs leading-none font-bold text-live">{formatBoost(match.boost)}</span>
        )}
      </span>

      {team(0)}

      {/* centre: score or kickoff, with the minute / day / FT underneath */}
      <span
        className={cn(
          "flex h-11 w-[60px] flex-col items-center justify-center gap-1 rounded-sm max-[359px]:w-[54px]",
          live ? "bg-live-soft" : done ? "bg-surface-2" : "",
        )}
      >
        <span className={cn("flex items-center font-display text-[19px] leading-none font-bold", !live && !done && "text-[17px]")}>
          {live || done ? (
            <>
              {formatNumber(h)}
              <span className="mx-1 text-muted-foreground">–</span>
              {formatNumber(a)}
            </>
          ) : (
            match.kickoff
          )}
        </span>
        <span className="flex items-center gap-1 text-[11px] leading-none font-semibold">
          {live ? (
            <>
              <LiveDot className="size-[5px]" />
              <span className="font-display text-xs text-live">{formatMinute(match.minute ?? 0)}</span>
            </>
          ) : done ? (
            <span className="text-muted-foreground">پایان</span>
          ) : (
            <span className="font-medium text-muted-foreground">{match.day ?? "امروز"}</span>
          )}
        </span>
      </span>

      {team(1)}

      {/* end: your stake if you're in (points + hot-streak flame, or calls made), else a chevron */}
      <span className="flex flex-col items-center justify-center gap-1">
        {you ? (
          upcoming ? (
            <>
              <span className="font-display text-[15px] leading-none font-bold text-primary">{formatNumber(you.calls)}</span>
              <span className="text-[11px] leading-none text-muted-foreground max-[359px]:hidden">پیش‌بینی</span>
            </>
          ) : (
            <>
              <span className="font-display text-[15px] leading-none font-bold text-primary">{formatSigned(you.points)}</span>
              {hot ? <StreakFlame count={you.streak} /> : <span className="text-[11px] leading-none text-muted-foreground max-[359px]:hidden">امتیاز</span>}
            </>
          )
        ) : href ? (
          <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
        ) : null}
      </span>
    </>
  );

  // symmetric: an edge column on each side, so the score / kickoff box sits on the card's centre line.
  // The edges are only wide when they carry something (a boost tag, your calls / points); otherwise they
  // shrink to the chevron's width and the team names get the room.
  const wideEdge = !!you || (showBoost && !!match.boost && !done);
  const row = cn(
    "grid items-center gap-1.5 px-1.5 py-2.5 max-[359px]:gap-1 max-[359px]:px-1",
    wideEdge
      ? "grid-cols-[44px_minmax(0,1fr)_auto_minmax(0,1fr)_44px] max-[359px]:grid-cols-[30px_minmax(0,1fr)_auto_minmax(0,1fr)_30px]"
      : "grid-cols-[24px_minmax(0,1fr)_auto_minmax(0,1fr)_24px] max-[359px]:grid-cols-[20px_minmax(0,1fr)_auto_minmax(0,1fr)_20px]",
  );

  return (
    <div className={cn("[&+&]:border-t [&+&]:border-line", className)}>
      {href ? (
        <Link
          href={href}
          aria-label={label}
          className={cn(
            row,
            "outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60",
          )}
        >
          {body}
        </Link>
      ) : (
        <div className={row} role="group" aria-label={label}>
          {body}
        </div>
      )}
    </div>
  );
}
