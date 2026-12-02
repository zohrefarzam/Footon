"use client";

import { BoostBadge } from "@/components/footon/boost-badge";
import { SectionHeading } from "@/components/footon/section-heading";
import { TypeIcon } from "@/components/footon/prediction-builder";
import { Card, CardRow } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { useAdmin, type AdminMarket } from "@/lib/admin/store";
import { formatMinute, formatNumber, matchup } from "@/lib/format";
import { matches } from "@/lib/mock-data";
import { PREDICTION_LABELS } from "@/lib/predictions";
import { cn } from "@/lib/utils";
import { AdminPage, NumberField, Pagination, usePaged } from "./kit";

/** Type · min stake · lock minute · on: one row on desktop; on phones the fields drop under the name. */
const COLS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 lg:grid-cols-[minmax(0,1fr)_148px_148px_44px]";

export function PredictionsAdmin() {
  const markets = useAdmin((s) => s.markets);
  const boosted = useAdmin((s) => s.boosted);
  const set = useAdmin((s) => s.set);
  const put = (m: AdminMarket) => set("markets", markets.map((x) => (x.type === m.type ? m : x)));
  const upcoming = matches.filter((m) => m.status === "upcoming");
  const paged = usePaged(upcoming, 10);
  const open = markets.filter((m) => m.enabled).length;
  const boostedCount = upcoming.filter((m) => boosted.includes(m.id)).length;

  return (
    <AdminPage title="پیش‌بینی‌ها" note="کدوم نوع‌ها باز باشن، حداقل شرط، تا کی بازن و کدوم بازی‌ها ۲ برابر می‌دن.">
      <div className="flex flex-col gap-[18px] lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start lg:gap-6">
        <section aria-labelledby="markets" className="flex flex-col gap-2.5">
          <SectionHeading id="markets" title="نوع پیش‌بینی" meta={<span className="text-xs text-muted-foreground">{formatNumber(open)} از {formatNumber(markets.length)} باز</span>} />
          <Card className="overflow-hidden">
            <div aria-hidden="true" className={cn(COLS, "hidden border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid")}>
              <span>نوع</span>
              <span>حداقل شرط</span>
              <span>قفل در دقیقه</span>
              <span className="text-center">باز</span>
            </div>
            {markets.map((m) => (
              <CardRow key={m.type} className={cn(COLS, "transition-colors hover:bg-surface-hover")}>
                <div className={cn("flex min-w-0 items-center gap-3 transition-opacity", !m.enabled && "opacity-50")}>
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
                    <TypeIcon type={m.type} />
                  </span>
                  <label htmlFor={`mk-${m.type}`} className="min-w-0 text-[15px] font-semibold">
                    {PREDICTION_LABELS[m.type]}
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {!m.enabled ? "خاموشه، بازیکن‌ها نمی‌بیننش" : m.locksAtMinute > 0 ? `تا دقیقهٔ ${formatMinute(m.locksAtMinute)} بازه` : "تا شروع بازی بازه"}
                    </span>
                  </label>
                </div>
                <Switch id={`mk-${m.type}`} checked={m.enabled} onCheckedChange={(enabled) => put({ ...m, enabled })} className="justify-self-end lg:order-last lg:justify-self-center" />
                {/* phones: a two-field row under the name; desktop: the fields sit in their own columns */}
                <div className="col-span-2 grid grid-cols-2 gap-2 lg:contents">
                  <NumberField label="حداقل شرط" labelClassName="lg:sr-only" suffix="سکه" disabled={!m.enabled} value={m.minStake} onChange={(minStake) => put({ ...m, minStake })} className="gap-1 [&_input]:h-11" />
                  <NumberField label="قفل در دقیقه" labelClassName="lg:sr-only" suffix="دقیقه" disabled={!m.enabled} value={m.locksAtMinute} onChange={(v) => put({ ...m, locksAtMinute: Math.min(v, 90) })} className="gap-1 [&_input]:h-11" />
                </div>
              </CardRow>
            ))}
          </Card>
          <p className="px-1 text-xs text-muted-foreground">قفل در دقیقهٔ ۰ یعنی با شروع بازی بسته میشه.</p>
        </section>

        <section aria-labelledby="boosts" className="flex flex-col gap-2.5">
          <SectionHeading
            id="boosts"
            title="بازی‌های ۲ برابر"
            meta={<span className="text-xs text-muted-foreground">{formatNumber(boostedCount)} از {formatNumber(upcoming.length)} • برد سکه‌ها ۲ برابر، امتیاز همون</span>}
          />
          <Card className="overflow-hidden">
            {upcoming.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">بازی پیش رویی نیست.</p>}
            {paged.items.map((m) => {
              const on = boosted.includes(m.id);
              return (
                <CardRow key={m.id} className="transition-colors hover:bg-surface-hover">
                  <label htmlFor={`bo-${m.id}`} className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-semibold">{matchup(m.home.name, m.away.name)}</span>
                      {on && <BoostBadge />}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {m.day ?? "امروز"} • {m.kickoff}
                    </span>
                  </label>
                  <Switch id={`bo-${m.id}`} checked={on} onCheckedChange={(v) => set("boosted", v ? [...boosted, m.id] : boosted.filter((id) => id !== m.id))} />
                </CardRow>
              );
            })}
            <Pagination paged={paged} />
          </Card>
        </section>
      </div>
    </AdminPage>
  );
}
