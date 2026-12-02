"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, FlaskConical, KeyRound, Shield, TriangleAlert, X } from "lucide-react";

import { PitchMarkings } from "@/components/footon/pitch-markings";
import { Skeleton } from "@/components/ui/skeleton";
import type { AuditAction, AuditOutcome } from "@/lib/admin/api";
import { useAdmins, useAuditWindow, useMissingPersianCount } from "@/lib/admin/queries";
import { actionsPerDay, outcomeSplit, topBy, type DayCount } from "@/lib/admin/stats";
import { useAdmin } from "@/lib/admin/store";
import { formatCoins } from "@/lib/economy";
import { formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ChartCard, Donut } from "./charts";
import { LoadError } from "./remote";

const DAYS = 14;
const dayShort = new Intl.DateTimeFormat("fa-IR", { day: "numeric", month: "short" });
const dayLong = new Intl.DateTimeFormat("fa-IR", { weekday: "long", day: "numeric", month: "long" });

const OUTCOME: Record<AuditOutcome, { label: string; fill: string }> = {
  Succeeded: { label: "موفق", fill: "bg-primary" },
  Rejected: { label: "رد شد", fill: "bg-dim-strong" },
  Failed: { label: "خطا", fill: "bg-loss" },
};
const ORDER: AuditOutcome[] = ["Succeeded", "Rejected", "Failed"];

/** The outcome's shape, so the legend never leans on hue alone: check, ring, cross. */
function OutcomeGlyph({ outcome }: { outcome: AuditOutcome }) {
  if (outcome === "Succeeded") return <Check className="size-3 text-primary" strokeWidth={3} aria-hidden="true" />;
  if (outcome === "Failed") return <X className="size-3 text-loss" strokeWidth={3} aria-hidden="true" />;
  return <span className="size-2.5 rounded-full border-[1.5px] border-dim-strong" aria-hidden="true" />;
}

/**
 * The admin's home: what happened in the panel lately, from the backend's audit log, as the one hero chart;
 * a line of what needs you; parts-of-a-whole donuts (outcomes, admin accounts, demo missions); the busiest admins
 * and commands; then the demo sections' numbers, marked as demo.
 * Navigation lives in the shell: the sidebar on desktop, the top bar menu on phones.
 */
export function AdminOverview() {
  const audit = useAuditWindow(DAYS);
  const actions = audit.data?.actions ?? [];

  return (
    <>
      <header className="flex items-center justify-between gap-3 lg:border-b lg:border-line lg:pb-5">
        <div>
          <h1 className="text-[22px] font-bold lg:text-[28px]">نمای کلی</h1>
          <p className="text-[13px] text-muted-foreground lg:text-sm">کارهای پنل در {formatNumber(DAYS)} روز گذشته و چیزهایی که منتظر تو هستن.</p>
        </div>
      </header>

      <ActivityHero actions={actions} state={audit} />
      <AttentionLine actions={actions} ready={audit.isSuccess} />

      <div className="grid gap-3 lg:grid-cols-3 lg:gap-4">
        <OutcomeDonut actions={actions} ready={audit.isSuccess} />
        <AdminsDonut />
        <MissionsDonut />
      </div>

      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <TopList title="پرکارترین ادمین‌ها" rows={topBy(actions, (a) => a.adminUsername)} ready={audit.isSuccess} />
        <TopList title="کارهای پرتکرار" rows={topBy(actions, (a) => a.command)} ready={audit.isSuccess} />
      </div>

      <DemoNumbers />
    </>
  );
}

// ---- the hero: actions per day

function ActivityHero({ actions, state }: { actions: AuditAction[]; state: ReturnType<typeof useAuditWindow> }) {
  const days = actionsPerDay(actions, DAYS);

  return (
    <section aria-labelledby="activity" className="floodlight relative isolate overflow-hidden rounded-[22px] border border-line-strong p-4 lg:p-7">
      <PitchMarkings variant="centre" className="-z-10 opacity-60" />
      <h2 id="activity" className="text-[15px] font-semibold text-muted-foreground">
        کار ادمین‌ها • {formatNumber(DAYS)} روز گذشته
      </h2>

      {state.isPending ? (
        <div className="mt-4 flex flex-col gap-5" aria-busy="true" aria-label="دارم می‌گیرم">
          <Skeleton className="h-14 w-40" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : state.isError ? (
        <div className="mt-4">
          <LoadError error={state.error} onRetry={() => state.refetch()} />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-end lg:gap-10">
          <div className="flex flex-col gap-4">
            <p>
              <span className="block font-display text-[56px] leading-none font-bold">{formatNumber(actions.length)}</span>
              <span className="mt-1 block text-[13px] text-muted-foreground">کار ثبت شده</span>
            </p>
            {state.data.truncated && <p className="text-xs text-muted-foreground">لاگ خیلی شلوغ بود؛ فقط {formatNumber(actions.length)} کار آخر شمرده شد.</p>}
          </div>
          {actions.length ? <DayColumns days={days} /> : <p className="py-10 text-center text-sm text-muted-foreground lg:py-16">تو این {formatNumber(DAYS)} روز کاری ثبت نشده.</p>}
        </div>
      )}
    </section>
  );
}

/**
 * One column per day, today last (on the left, in RTL). Neutral columns, today bright: the chart asks
 * "how busy", not "how good". Each column is focusable and names its day on hover or focus;
 * a hidden table carries the same numbers for screen readers.
 */
function DayColumns({ days }: { days: DayCount[] }) {
  const max = Math.max(...days.map((d) => d.count), 1);
  const [active, setActive] = useState<number | null>(null);
  const shown = active ?? days.length - 1;
  const d = days[shown];

  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-3 text-xs text-muted-foreground" aria-live="polite">
        <span>{shown === days.length - 1 ? "امروز" : dayLong.format(d.date)}</span>
        <span>
          <span className="font-display text-[15px] font-bold text-foreground">{formatNumber(d.count)}</span> کار
          {d.byOutcome.Failed > 0 && <span className="text-loss"> • {formatNumber(d.byOutcome.Failed)} خطا</span>}
        </span>
      </figcaption>
      <div className="relative mt-2 h-36 border-b border-line-strong lg:h-44">
        {/* one recessive gridline at the busiest day, labelled */}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 border-t border-line" />
        <span aria-hidden="true" className="absolute -top-4 end-0 font-display text-[11px] text-muted-foreground">
          {formatNumber(max)}
        </span>
        <div className="absolute inset-0 flex items-end gap-0.5" onMouseLeave={() => setActive(null)}>
          {days.map((day, i) => {
            const today = i === days.length - 1;
            return (
              <button
                key={day.day}
                type="button"
                aria-label={`${dayLong.format(day.date)}: ${formatNumber(day.count)} کار`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="group flex h-full flex-1 items-end justify-center rounded-t-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <span
                  className={cn(
                    "w-full max-w-4 rounded-t-[4px] transition-colors",
                    today ? "bg-foreground" : active === i ? "bg-muted-foreground" : "bg-muted-foreground/45",
                  )}
                  style={{ height: day.count ? `${Math.max((day.count / max) * 100, 3)}%` : "2px" }}
                />
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground" aria-hidden="true">
        <span>{dayShort.format(days[0].date)}</span>
        <span>{dayShort.format(days[Math.floor(days.length / 2)].date)}</span>
        <span>امروز</span>
      </div>
      <table className="sr-only">
        <caption>کارهای هر روز</caption>
        <thead>
          <tr>
            <th>روز</th>
            <th>همه</th>
            <th>موفق</th>
            <th>رد شد</th>
            <th>خطا</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.day}>
              <td>{dayLong.format(day.date)}</td>
              <td>{formatNumber(day.count)}</td>
              <td>{formatNumber(day.byOutcome.Succeeded)}</td>
              <td>{formatNumber(day.byOutcome.Rejected)}</td>
              <td>{formatNumber(day.byOutcome.Failed)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

// ---- what needs you, as one line of links (not cards: the charts carry the page)

function AttentionLine({ actions, ready }: { actions: AuditAction[]; ready: boolean }) {
  const admins = useAdmins();
  const missing = useMissingPersianCount();
  const temp = admins.data?.filter((a) => a.isActive && a.mustChangePassword).length ?? 0;
  const failed = actions.filter((a) => a.outcome === "Failed").length;
  const m = missing.data;
  const items = [
    temp > 0 && { href: "/admin/admins", icon: <KeyRound className="size-3.5" />, text: `${formatNumber(temp)} ادمین هنوز رمز موقت دارن` },
    m && m.count > 0 && { href: "/admin/teams", icon: <Shield className="size-3.5" />, text: `${formatNumber(m.count)}${m.more ? "+" : ""} تیم اسم فارسی ندارن` },
    ready && failed > 0 && { href: "/admin/audit", icon: <TriangleAlert className="size-3.5 text-loss" />, text: `${formatNumber(failed)} کار به خطا خورد` },
  ].filter(Boolean) as { href: string; icon: React.ReactNode; text: string }[];
  if (!ready || admins.isPending || missing.isPending) return null;

  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
      {items.length === 0 ? (
        <span className="flex items-center gap-1.5">
          <Check className="size-3.5 text-primary" strokeWidth={3} aria-hidden="true" />
          چیزی منتظر تو نیست.
        </span>
      ) : (
        items.map((it) => (
          <Link key={it.href} href={it.href} className="group flex items-center gap-1.5 rounded-sm outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60">
            <span aria-hidden="true">{it.icon}</span>
            {it.text}
            <ChevronRight className="size-3.5 transition-transform rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
          </Link>
        ))
      )}
    </p>
  );
}

// ---- parts of a whole

function DonutSkeleton() {
  return (
    <div className="flex items-center gap-5" aria-busy="true" aria-label="دارم می‌گیرم">
      <Skeleton className="size-32 rounded-full" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-3/5" />
      </div>
    </div>
  );
}

function OutcomeDonut({ actions, ready }: { actions: AuditAction[]; ready: boolean }) {
  const split = outcomeSplit(actions);
  const color: Record<AuditOutcome, string> = { Succeeded: "var(--primary)", Rejected: "var(--dim-strong)", Failed: "var(--loss)" };
  return (
    <ChartCard title={`نتیجهٔ کارها • ${formatNumber(DAYS)} روز`} action={<QuietLink href="/admin/audit">گزارش</QuietLink>}>
      {ready ? (
        <Donut
          total="کار"
          empty="تو این مدت کاری ثبت نشده."
          slices={ORDER.map((o) => ({ key: o, label: OUTCOME[o].label, value: split[o], color: color[o], glyph: <OutcomeGlyph outcome={o} /> }))}
        />
      ) : (
        <DonutSkeleton />
      )}
    </ChartCard>
  );
}

function AdminsDonut() {
  const admins = useAdmins();
  const list = admins.data ?? [];
  return (
    <ChartCard title="حساب‌های ادمین" action={<QuietLink href="/admin/admins">ادمین‌ها</QuietLink>}>
      {admins.isPending ? (
        <DonutSkeleton />
      ) : admins.isError ? (
        <LoadError error={admins.error} onRetry={() => admins.refetch()} />
      ) : (
        <Donut
          total="ادمین"
          slices={[
            { key: "ready", label: "فعال", value: list.filter((a) => a.isActive && !a.mustChangePassword).length },
            { key: "temp", label: "فعال، با رمز موقت", value: list.filter((a) => a.isActive && a.mustChangePassword).length },
            { key: "off", label: "غیرفعال", value: list.filter((a) => !a.isActive).length },
          ]}
        />
      )}
    </ChartCard>
  );
}

const QUEST_KINDS = [
  { key: "daily", label: "روزانه" },
  { key: "weekly", label: "هفتگی" },
  { key: "seasonal", label: "فصلی" },
  { key: "group", label: "گروهی" },
] as const;

/** Demo data: the in-memory missions, turned-on ones by kind. */
function MissionsDonut() {
  const quests = useAdmin((s) => s.quests);
  const on = quests.filter((q) => q.enabled);
  return (
    <ChartCard title="مأموریت‌های روشن بر اساس نوع" demo action={<QuietLink href="/admin/missions">مأموریت‌ها</QuietLink>}>
      <Donut total="مأموریت" slices={QUEST_KINDS.map((k) => ({ key: k.key, label: k.label, value: on.filter((q) => q.kind === k.key).length }))} />
    </ChartCard>
  );
}

function QuietLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group flex items-center gap-0.5 rounded-sm text-xs font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60">
      {children}
      <ChevronRight className="size-3.5 transition-transform rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/** The top five of something as a ranked bar list: name, a neutral bar to scale, the count. */
function TopList({ title, rows, ready }: { title: string; rows: { name: string; count: number }[]; ready: boolean }) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ChartCard title={`${title} • ${formatNumber(DAYS)} روز`}>
      {!ready ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-5 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">هنوز چیزی نیست.</p>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {rows.map((r) => (
            <li key={r.name} className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_2.5rem] items-center gap-3">
              <span className="truncate">
                <bdi lang="en" dir="ltr" className="font-mono text-[12px]">
                  {r.name}
                </bdi>
              </span>
              <span className="h-2 rounded-full bg-track" aria-hidden="true">
                <span className="block h-full rounded-full bg-muted-foreground/70" style={{ width: `${(r.count / max) * 100}%` }} />
              </span>
              <span className="text-end font-display text-[15px] font-bold">{formatNumber(r.count)}</span>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}

// ---- demo sections, labelled as such

function DemoNumbers() {
  const s = useAdmin();
  const predictions = s.users.reduce((n, u) => n + u.predictions, 0);
  const right = s.users.reduce((n, u) => n + u.right, 0);
  const items: { href: string; label: string; value: string; coin?: boolean }[] = [
    { href: "/admin/users", label: "بازیکن", value: formatNumber(s.users.length) },
    { href: "/admin/users", label: "سکه دست بازیکن‌ها", value: formatCoins(s.users.reduce((n, u) => n + u.coins, 0)), coin: true },
    { href: "/admin/users", label: "پیش‌بینی درست", value: predictions ? formatPercent((right / predictions) * 100) : "—" },
    { href: "/admin/banners", label: "بنر روی خانه", value: formatNumber(s.banners.length) },
    { href: "/admin/shop", label: "کالای روشن فروشگاه", value: formatNumber(s.shop.filter((i) => i.enabled).length) },
    { href: "/admin/missions", label: "مأموریت فعال", value: formatNumber(s.quests.filter((q) => q.enabled).length) },
  ];
  return (
    <section aria-labelledby="demo" className="rounded-xl border border-dashed border-line-strong bg-dots p-4 lg:p-5">
      <h2 id="demo" className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
        <FlaskConical className="size-4" aria-hidden="true" />
        دادهٔ آزمایشی: این بخش‌ها هنوز به سرور وصل نیستن
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-6">
        {items.map((it) => (
          <li key={it.label}>
            <Link href={it.href} className="block rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <span className={cn("block font-display text-[22px] leading-tight font-bold", it.coin && "text-live")}>{it.value}</span>
              <span className="block text-xs text-muted-foreground">{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
