import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { AppShell } from "@/components/footon/app-shell";
import { RankStrip, toPromotion, type Division } from "@/components/footon/division-card";
import { LeagueBadge } from "@/components/footon/league-badge";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { SectionHeading } from "@/components/footon/section-heading";
import { StandingCard } from "@/components/footon/standing-card";
import { Standings } from "@/components/footon/standings";
import { Card } from "@/components/ui/card";
import { cn, ordinal } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { Standing } from "@/lib/leaderboard/standing";

export type FriendsLeague = { id: string; name: string; href?: string; sub: string; rank?: number; won?: boolean };

const rowClass = "flex items-center gap-3 px-4 py-3.5 [&+&]:border-t [&+&]:border-line";

/**
 * Your division as a football table: a floodlit header with your place, the
 * gap to promotion and the whole table as a rank strip; then the table itself
 * (medals for the top three, promotion and drop lines, your row soft-lime);
 * then your place among every player (`StandingCard`), then your friends' leagues, each opening its own table when it has a page.
 * Points only: coins never change a place here. `need` overrides the gap to promotion when the server counted it.
 */
export function LeaderboardBoard({
  division: d,
  leagues,
  need: serverNeed,
  standing,
}: {
  division: Division;
  leagues: FriendsLeague[];
  need?: number;
  /** Your place among every player; left out (e.g. the request failed) hides the card. */
  standing?: Standing | "loading";
}) {
  const you = d.rows.find((r) => r.you);
  const need = serverNeed ?? toPromotion(d);

  return (
    <AppShell>
      <header className="floodlight relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl border border-line-strong bg-surface p-4">
        <PitchMarkings variant="box" corners className="-z-10" />
        <div className="flex items-center gap-3">
          <LeagueBadge name={d.name} tone="silver" size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
              هفتهٔ {formatNumber(d.week)} • {d.endsIn} تا پایان
            </p>
            <h1 className="mt-0.5 font-display text-[32px] leading-none font-bold tracking-[0.02em] uppercase">دستهٔ {d.name}</h1>
          </div>
        </div>
        {you?.rank && (
          <>
            <div className="flex items-end justify-between gap-4">
              <p className="font-display text-[64px] leading-[0.85] font-bold text-primary">
                {ordinal(you.rank)}
                <span className="ms-2 text-2xl text-muted-foreground">از {formatNumber(d.size)}</span>
              </p>
              <dl className="flex gap-4 pb-1 text-end">
                <div className="flex flex-col-reverse">
                  <dt className="text-[11px] text-muted-foreground">امتیاز</dt>
                  <dd className="font-display text-[26px] leading-none font-bold">{formatNumber(you.points)}</dd>
                </div>
                <div className="flex flex-col-reverse">
                  <dt className="text-[11px] text-muted-foreground">تا صعود</dt>
                  <dd className="font-display text-[26px] leading-none font-bold">{need ? formatNumber(need) : "صعود"}</dd>
                </div>
              </dl>
            </div>
            <RankStrip rank={you.rank} size={d.size} promote={d.promote} relegate={d.relegate} />
            <p className="text-xs text-muted-foreground">
              آخر هفته {formatNumber(d.promote)} نفر اول یه دسته میرن بالا و {formatNumber(d.relegate)} نفر آخر میان پایین. فقط پیش‌بینی درست امتیاز داره.
            </p>
          </>
        )}
      </header>

      {standing && <StandingCard standing={standing} />}

      <section aria-labelledby="lb-table" className="flex flex-col gap-2.5">
        <SectionHeading id="lb-table" title="جدول" meta={<span className="text-xs font-medium text-muted-foreground">{formatNumber(d.size)} بازیکن</span>} />
        <Card className="overflow-hidden pb-1">
          <Standings rows={d.rows} caption={`دستهٔ ${d.name}، هفتهٔ ${formatNumber(d.week)}`} zones={{ promote: d.promote, relegate: d.relegate, size: d.size }} />
        </Card>
      </section>

      {leagues.length > 0 && (
        <section aria-labelledby="lb-leagues" className="flex flex-col gap-2.5">
          <SectionHeading id="lb-leagues" title="لیگ‌های دوستان" />
          <Card className="overflow-hidden">
            {leagues.map((l) => {
              const body = (
                <>
                  <LeagueBadge name={l.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{l.name}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{l.sub}</span>
                  </span>
                  {l.rank ? <span className={cn("font-display text-xl font-bold", l.won ? "text-gold" : "text-primary")}>{ordinal(l.rank)}</span> : null}
                  {l.href && <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />}
                </>
              );
              return l.href ? (
                <Link
                  key={l.id}
                  href={l.href}
                  className={cn(rowClass, "outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60")}
                >
                  {body}
                </Link>
              ) : (
                <div key={l.id} className={rowClass}>
                  {body}
                </div>
              );
            })}
          </Card>
        </section>
      )}
    </AppShell>
  );
}
