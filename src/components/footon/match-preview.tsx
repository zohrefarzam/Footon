import { CalendarDays, Check, CloudSun, MapPin, Minus, Newspaper, X } from "lucide-react";

import { Card, CardRow } from "@/components/ui/card";
import { longDate } from "@/lib/dates";
import { jalaliDay } from "@/lib/jalali";
import type { FormResult, Match, MatchPreview, Team } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { TeamCrest } from "./team-crest";
import { formatNumber } from "@/lib/format";

const icon = "size-[18px] shrink-0 text-muted-foreground";

/**
 * Match info as one divided list: when (the real kickoff date when the data has it), where (city and capacity on
 * one line) and, only when there's a real forecast, the weather. Icons are muted (information, not action).
 */
export function MatchInfo({ match: m, preview: p }: { match: Match; preview: MatchPreview }) {
  const when = m.kickoffAt ? jalaliDay(new Date(m.kickoffAt)) : longDate(m.dayOffset);
  const where = [p.venue.city, p.venue.capacity > 0 ? `ظرفیت ${formatNumber(p.venue.capacity)}` : ""].filter(Boolean).join(" • ");
  return (
    <Card className="overflow-hidden">
      <CardRow>
        <CalendarDays className={icon} aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{when}</p>
          <p className="text-[13px] text-muted-foreground">
            شروع <span className="font-display text-sm font-bold text-foreground">{m.kickoff}</span>
            {m.competition && <> • {m.competition}</>}
          </p>
        </div>
      </CardRow>
      {p.venue.name && (
        <CardRow>
          <MapPin className={icon} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold">{p.venue.name}</p>
            {where && <p className="text-[13px] text-muted-foreground">{where}</p>}
          </div>
        </CardRow>
      )}
      {p.weather?.sky && (
        <CardRow>
          <CloudSun className={icon} aria-hidden="true" />
          <p className="flex-1 text-[13px] text-muted-foreground">هوا</p>
          <p className="text-sm font-semibold">
            <span className="font-display text-[15px] font-bold">{formatNumber(p.weather.tempC)}°</span> • {p.weather.sky}
          </p>
        </CardRow>
      )}
    </Card>
  );
}

const formLabel: Record<FormResult, string> = { W: "برد", D: "مساوی", L: "باخت" };
const FormIcon = { W: Check, D: Minus, L: X } as const;

/** "۳ برد • ۱ مساوی • ۱ باخت", skipping what didn't happen. */
function tally(results: FormResult[]) {
  return (["W", "D", "L"] as const)
    .map((r) => [r, results.filter((x) => x === r).length] as const)
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${formatNumber(n)} ${formLabel[r]}`)
    .join(" • ");
}

/**
 * Last five league results per team, oldest to newest (right to left). Each result is a disc that says it
 * three ways: icon (✓ – ✗), colour (a win is green, a loss red, a draw neutral) and the tally under the name.
 */
export function TeamForm({ home, away, form }: { home: Team; away: Team; form: MatchPreview["form"] }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-1">
        <h3 className="text-[13px] font-medium text-muted-foreground">فرم پنج بازی اخیر</h3>
        <p className="text-xs text-muted-foreground" aria-hidden="true">
          قدیمی ← جدید
        </p>
      </div>
      {([
        [home, form.home],
        [away, form.away],
      ] as const).map(([t, results], i) => (
        <CardRow key={t.code} className="py-3">
          <TeamCrest code={t.code} colors={t.colors} logo={t.logo} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] leading-snug font-semibold">
              {t.name}
              <span className="sr-only"> ({i === 0 ? "میزبان" : "میهمان"})</span>
            </p>
            {results.length > 0 && <p className="text-xs text-muted-foreground">{tally(results)}</p>}
          </div>
          <ol className="flex shrink-0 gap-1.5" aria-label={`نتیجه‌های ${t.name}، از قدیمی به جدید: ${results.map((r) => formLabel[r]).join("، ")}`}>
            {results.map((r, j) => {
              const Icon = FormIcon[r];
              return (
                <li
                  key={j}
                  aria-hidden="true"
                  className={cn(
                    "flex size-[26px] items-center justify-center rounded-full max-[359px]:size-[22px]",
                    r === "W" && "border border-primary-line bg-primary-soft text-primary",
                    r === "D" && "bg-surface-3 text-muted-foreground",
                    r === "L" && "border border-loss/50 bg-loss-soft text-loss",
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={3} />
                </li>
              );
            })}
          </ol>
        </CardRow>
      ))}
    </Card>
  );
}

/** One headline about the match (FotMob's news card). */
export function MatchNews({ news }: { news: NonNullable<MatchPreview["news"]> }) {
  return (
    <Card className="flex-row items-start gap-3 p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-surface-3">
        <Newspaper className="size-5 text-muted-foreground" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[15px] leading-snug font-semibold text-balance">{news.title}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {news.source} • {news.ago}
        </p>
      </div>
    </Card>
  );
}
