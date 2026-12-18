import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronRight, Clock } from "lucide-react";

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

function HeaderStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center gap-1 py-3 [&+&]:border-s [&+&]:border-line">
      <dt className="order-2 text-[11px] text-muted-foreground">{label}</dt>
      <dd className="order-1 font-display text-[22px] leading-none font-bold">{value}</dd>
    </div>
  );
}

/** The week's rule in one line, saying only the zones the division has. */
function ruleLine(d: Division) {
  const up = d.promote > 0 ? `${formatNumber(d.promote)} نفر اول میرن دستهٔ بالاتر` : "";
  const down = d.relegate > 0 ? `${formatNumber(d.relegate)} نفر آخر میان پایین` : "";
  const zones = [up, down].filter(Boolean).join(" و ");
  return `${zones ? `آخر هفته ${zones}. ` : ""}فقط پیش‌بینی درست امتیاز داره.`;
}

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
  const inZone = Boolean(you?.rank && d.promote > 0 && you.rank <= d.promote);
  const dropping = Boolean(you?.rank && d.relegate > 0 && you.rank > d.size - d.relegate);

  return (
    <AppShell>
      <header className="floodlight relative isolate flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-surface">
        <PitchMarkings variant="box" corners className="-z-10" />
        <div className="flex items-center gap-3 px-4 pt-4">
          <LeagueBadge name={d.name} tone="division" size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[22px] leading-tight font-bold">دستهٔ {d.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span>هفتهٔ {formatNumber(d.week)}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-live-soft px-2 py-0.5 font-medium text-live">
                <Clock className="size-3" aria-hidden="true" />
                {d.endsIn} تا پایان هفته
              </span>
            </p>
          </div>
        </div>

        {you?.rank ? (
          <>
            <div className="flex items-end gap-3 px-4 pt-5 pb-4">
              <p className="font-display text-[64px] leading-[0.8] font-bold text-primary">
                <span className="sr-only">جای تو: </span>
                {ordinal(you.rank)}
              </p>
              <p className="pb-1 text-sm text-muted-foreground">از {formatNumber(d.size)} نفر</p>
              {inZone && (
                <span className="ms-auto mb-1 inline-flex items-center gap-1 rounded-full border border-primary-line bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary">
                  <ArrowUp className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
                  منطقهٔ صعود
                </span>
              )}
              {dropping && (
                <span className="ms-auto mb-1 inline-flex items-center gap-1 rounded-full bg-loss-soft px-2.5 py-1 text-xs font-semibold text-loss">
                  <ArrowDown className="size-3.5" strokeWidth={2.6} aria-hidden="true" />
                  منطقهٔ سقوط
                </span>
              )}
            </div>
            {d.size >= 5 && <RankStrip rank={you.rank} size={d.size} promote={d.promote} relegate={d.relegate} className="mx-4 mb-4" />}
            <dl className="grid auto-cols-fr grid-flow-col border-t border-line bg-background/40">
              <HeaderStat label="امتیاز" value={formatNumber(you.points)} />
              <HeaderStat label="درست" value={`${formatNumber(you.right ?? 0)} از ${formatNumber(you.calls ?? 0)}`} />
              {d.promote > 0 && !inZone && need ? <HeaderStat label="امتیاز تا صعود" value={formatNumber(need)} /> : null}
            </dl>
          </>
        ) : (
          <p className="px-4 pt-4 pb-4 text-sm text-muted-foreground">با اولین پیش‌بینیِ این هفته جات توی جدول معلوم میشه.</p>
        )}
        <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-muted-foreground">{ruleLine(d)}</p>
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
