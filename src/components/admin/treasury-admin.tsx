"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";

import { PitchMarkings } from "@/components/footon/pitch-markings";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import type { AdminTreasuryDayTotal, AdminTreasuryEntry, AdminTreasuryKindTotal } from "@/lib/admin/api";
import { TREASURY_ENTRIES_PAGE_SIZE, useTreasuryEntries, useTreasuryReport, type TreasuryFilter } from "@/lib/admin/queries";
import { formatNumber, formatSigned } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage } from "./kit";
import { CursorPagination, ListSkeleton, LoadError, useDebounced } from "./remote";

const TEHRAN = "Asia/Tehran";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const when = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });
const LABEL = "text-xs font-medium text-muted-foreground";

/** Ledger kind codes as an admin reads them; unknown codes stay as the backend sent them. */
const KIND_LABELS: Record<string, string> = {
  ChallengeEntry: "ورود به چالش",
  ChallengePrize: "جایزهٔ چالش",
  ChallengeRefund: "برگشت ورودی چالش",
  DivisionPromotion: "جایزهٔ ارتقای دسته",
  Reward: "جایزه",
  ShopPurchase: "خرید از فروشگاه",
};
const CURRENCY_LABELS: Record<string, string> = { Free: "سکهٔ رایگان", Premium: "سکهٔ ویژه" };
const kindLabel = (kind: string) => KIND_LABELS[kind] ?? kind;
const currencyLabel = (currency: string) => CURRENCY_LABELS[currency] ?? currency;

/** `YYYY-MM-DD` for `daysAgo` days back in Tehran, matching the quiz's day range. */
function zoneDay(daysAgo = 0) {
  const date = new Date(Date.now() - daysAgo * 86_400_000);
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: TEHRAN, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const at = (type: "year" | "month" | "day") => parts.find((p) => p.type === type)?.value ?? "";
  return `${at("year")}-${at("month")}-${at("day")}`;
}

/** A `YYYY-MM-DD` day in the Persian calendar; noon UTC so no zone shifts it. */
function faDate(ymd: string) {
  const d = new Date(`${ymd}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? ymd : d.toLocaleDateString("fa-IR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function Amount({ value, className }: { value: number; className?: string }) {
  return <span className={cn("font-display font-bold tabular-nums", value > 0 ? "text-live" : value < 0 ? "text-foreground" : "text-muted-foreground", className)}>{formatSigned(value)}</span>;
}

/** The coin ledger from the admin service: totals for a date range, the breakdown by kind and day, and every wallet movement. Read-only. */
export function TreasuryAdmin() {
  const [range, setRange] = useState(() => ({ from: zoneDay(6), to: zoneDay(0) }));
  const [currency, setCurrency] = useState("");
  const [kind, setKind] = useState("");
  const [rawUser, setRawUser] = useState("");
  const user = useDebounced(rawUser.trim(), 350);
  const userId = UUID.test(user) ? user : "";
  const userBad = !!user && !userId;
  const filter: TreasuryFilter = { from: range.from, to: range.to, currency, kind };
  const report = useTreasuryReport(filter);
  // the unfiltered report is the same cached query until a filter is picked; it keeps the two menus populated
  const facets = useTreasuryReport({ from: range.from, to: range.to, currency: "", kind: "" });
  const entries = useTreasuryEntries({ ...filter, userId });
  const fromId = useId();
  const toId = useId();
  const userIdInput = useId();

  const currencies = [...new Set((facets.data?.kinds ?? []).map((k) => k.currency))];
  const kinds = [...new Set((facets.data?.kinds ?? []).filter((k) => !currency || k.currency === currency).map((k) => k.kind))];
  const filtered = !!(currency || kind || userId);
  const hasFilter = !!(currency || kind || rawUser);
  const days = [...(report.data?.days ?? [])].filter((d) => d.entryCount > 0 || d.credited || d.debited).sort((a, b) => b.date.localeCompare(a.date) || a.currency.localeCompare(b.currency));
  const kindTotals = [...(report.data?.kinds ?? [])].sort((a, b) => b.credited + b.debited - (a.credited + a.debited) || a.kind.localeCompare(b.kind));
  const kindCurrencies = [...new Set(kindTotals.map((k) => k.currency))];
  const dayCurrencies = [...new Set(days.map((d) => d.currency))];

  // one server page at a time; back to the first page whenever a filter narrows the list
  const entriesKey = `${range.from}|${range.to}|${currency}|${kind}|${userId}`;
  const [at, setAt] = useState({ key: entriesKey, index: 0 });
  const index = at.key === entriesKey ? at.index : 0;
  const loaded = entries.data?.pages.length ?? 0;
  const rows = entries.data?.pages[index]?.items ?? [];
  const listTop = useRef<HTMLDivElement>(null);
  const go = async (next: number) => {
    if (next >= loaded) {
      const res = await entries.fetchNextPage();
      if ((res.data?.pages.length ?? 0) <= next) return;
    }
    setAt({ key: entriesKey, index: next });
    listTop.current?.scrollIntoView?.({ block: "nearest" });
  };

  const daysAgoActive = (n: number) => range.from === zoneDay(n - 1) && range.to === zoneDay(0);
  const lastDays = (n: number) => setRange({ from: zoneDay(n - 1), to: zoneDay(0) });
  const clearFilters = () => {
    setCurrency("");
    setKind("");
    setRawUser("");
  };

  return (
    <AdminPage title="خزانه‌داری" note="دفتر تراکنش‌های کیف پول بازیکن‌ها. فقط خوندنیه.">
      <Card className="flex flex-col gap-3 p-3.5">
        <div className="flex flex-wrap items-end gap-2">
          <div className="grid flex-1 basis-[260px] max-w-[300px] grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor={fromId} className={LABEL}>
                از
              </Label>
              <Input
                id={fromId}
                type="date"
                dir="ltr"
                value={range.from}
                max={range.to}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) setRange((r) => ({ from: v, to: v > r.to ? v : r.to }));
                }}
                className="h-11 w-full px-3 font-display text-[13px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor={toId} className={LABEL}>
                تا
              </Label>
              <Input
                id={toId}
                type="date"
                dir="ltr"
                value={range.to}
                min={range.from}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v) setRange((r) => ({ from: v < r.from ? v : r.from, to: v }));
                }}
                className="h-11 w-full px-3 font-display text-[13px]"
              />
            </div>
          </div>
          <Button variant={daysAgoActive(7) ? "soft" : "secondary"} size="sm" className="h-11 px-4" aria-pressed={daysAgoActive(7)} onClick={() => lastDays(7)}>
            {formatNumber(7)} روز اخیر
          </Button>
          <Button variant={daysAgoActive(30) ? "soft" : "secondary"} size="sm" className="h-11 px-4" aria-pressed={daysAgoActive(30)} onClick={() => lastDays(30)}>
            {formatNumber(30)} روز اخیر
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:gap-3">
          <SelectField className="lg:w-36" label="ارز" allLabel="همهٔ ارزها" value={currency} options={currencies} formatOption={currencyLabel} onChange={(v) => (setCurrency(v), setKind(""))} />
          <SelectField className="lg:w-36" label="نوع" allLabel="همهٔ نوع‌ها" value={kind} options={kinds} formatOption={kindLabel} onChange={setKind} />
          <div className="col-span-2 flex flex-col gap-1 lg:w-72">
            <Label htmlFor={userIdInput} className={LABEL}>
              کاربر (UUID)
            </Label>
            <div className="relative">
              <Input
                id={userIdInput}
                value={rawUser}
                dir="ltr"
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                onChange={(e) => setRawUser(e.target.value)}
                className="h-11 pe-10 font-mono text-[13px]"
              />
              {rawUser && (
                <button
                  type="button"
                  aria-label="پاک کردن شناسهٔ کاربر"
                  onClick={() => setRawUser("")}
                  className="absolute end-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          {hasFilter && (
            <Button variant="ghost" size="sm" className="col-span-2 h-11 px-3 text-muted-foreground lg:col-span-1 lg:ms-auto" onClick={clearFilters}>
              پاک کردن فیلترها
            </Button>
          )}
        </div>
        {userBad && <p className="text-xs text-muted-foreground">شناسهٔ کاربر باید یک UUID کامل باشه؛ تا اون موقع این فیلتر اعمال نمی‌شه.</p>}
      </Card>

      <section aria-labelledby="treasury-summary" className="floodlight relative isolate overflow-hidden rounded-[22px] border border-line-strong p-4 lg:p-6">
        <PitchMarkings variant="centre" className="-z-10 opacity-60" />
        <h2 id="treasury-summary" className="text-[15px] font-semibold text-muted-foreground">
          خلاصهٔ خزانه
          {report.data && (
            <>
              {" "}
              • {faDate(report.data.from)} تا {faDate(report.data.to)}
            </>
          )}
        </h2>

        {report.isPending ? (
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between" aria-busy="true" aria-label="دارم می‌گیرم">
            <div className="flex flex-col gap-2.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-12 w-44" />
              <Skeleton className="h-3 w-28" />
            </div>
            <div className="grid grid-cols-2 gap-2.5 lg:w-[340px]">
              <Skeleton className="h-[72px] rounded-2xl" />
              <Skeleton className="h-[72px] rounded-2xl" />
            </div>
          </div>
        ) : report.isError && !report.data ? (
          <LoadError error={report.error} onRetry={() => report.refetch()} />
        ) : report.data ? (
          <div className={cn("mt-4 flex flex-col gap-5 transition-opacity lg:flex-row lg:items-end lg:justify-between lg:gap-8", report.isPlaceholderData && "opacity-60")}>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">خالص تغییر</p>
              <p className={cn("mt-1 font-display text-[44px] leading-none font-bold lg:text-[56px]", report.data.netChange > 0 ? "text-live" : "text-foreground")}>{formatSigned(report.data.netChange)}</p>
              <p className="mt-2 text-xs text-muted-foreground">{formatNumber(report.data.entryCount)} تراکنش</p>
            </div>
            <dl className="grid grid-cols-2 gap-2.5 lg:w-[340px]">
              <div className="rounded-2xl border border-line-raised bg-surface-2/90 px-4 py-3">
                <dt className="text-xs text-muted-foreground">جمع افزایش</dt>
                <dd className="mt-1 font-display text-[24px] leading-none font-bold text-live">{formatNumber(report.data.totalCredited)}</dd>
              </div>
              <div className="rounded-2xl border border-line-raised bg-surface-2/90 px-4 py-3">
                <dt className="text-xs text-muted-foreground">جمع کاهش</dt>
                <dd className="mt-1 font-display text-[24px] leading-none font-bold">{formatNumber(report.data.totalDebited)}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="kinds-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="kinds-heading" className="text-[15px] font-semibold">
            به تفکیک نوع
          </h2>
          {kindTotals.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {formatNumber(kindTotals.length)} نوع{kindCurrencies.length === 1 && <> • {currencyLabel(kindCurrencies[0])}</>}
            </span>
          )}
        </div>
        <Card className="overflow-hidden">
          {report.isPending ? (
            <ListSkeleton rows={4} />
          ) : report.isError && !report.data ? (
            <LoadError error={report.error} onRetry={() => report.refetch()} />
          ) : kindTotals.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">تو این بازه تراکنشی نیست.</p>
          ) : (
            <table aria-busy={report.isFetching} className={cn("w-full border-collapse transition-opacity", report.isPlaceholderData && "opacity-60")}>
              <caption className="sr-only">جمع تراکنش‌ها به تفکیک نوع</caption>
              <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">
                    نوع
                  </th>
                  <th scope="col" className="w-24 px-4 py-2.5 text-end font-medium">
                    تعداد
                  </th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-end font-medium">
                    افزایش
                  </th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-end font-medium">
                    کاهش
                  </th>
                  <th scope="col" className="w-36 px-4 py-2.5 text-end font-medium">
                    خالص
                  </th>
                </tr>
              </thead>
              <tbody>
                {kindTotals.map((k) => (
                  <KindRow key={`${k.currency}|${k.kind}`} item={k} showCurrency={kindCurrencies.length > 1} />
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </section>

      <section aria-labelledby="days-heading" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="days-heading" className="text-[15px] font-semibold">
            روز به روز
          </h2>
          {days.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {formatNumber(days.length)} روز{dayCurrencies.length === 1 && <> • {currencyLabel(dayCurrencies[0])}</>}
            </span>
          )}
        </div>
        <Card className="overflow-hidden">
          {report.isPending ? (
            <ListSkeleton rows={4} />
          ) : report.isError && !report.data ? (
            <LoadError error={report.error} onRetry={() => report.refetch()} />
          ) : days.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">تو این بازه تراکنشی نیست.</p>
          ) : (
            <table aria-busy={report.isFetching} className={cn("w-full border-collapse transition-opacity", report.isPlaceholderData && "opacity-60")}>
              <caption className="sr-only">جمع تراکنش‌ها روز به روز</caption>
              <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">
                    روز
                  </th>
                  <th scope="col" className="w-24 px-4 py-2.5 text-end font-medium">
                    تعداد
                  </th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-end font-medium">
                    افزایش
                  </th>
                  <th scope="col" className="w-32 px-4 py-2.5 text-end font-medium">
                    کاهش
                  </th>
                  <th scope="col" className="w-36 px-4 py-2.5 text-end font-medium">
                    خالص
                  </th>
                </tr>
              </thead>
              <tbody>
                {days.map((d, i) => (
                  <DayRow key={`${d.date}|${d.currency}|${i}`} day={d} showCurrency={dayCurrencies.length > 1} />
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </section>

      <section aria-labelledby="entries-heading" className="flex flex-col gap-3">
        <h2 id="entries-heading" className="text-[15px] font-semibold">
          تراکنش‌ها
        </h2>
        <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
          {entries.isPending ? (
            <ListSkeleton rows={10} />
          ) : entries.isError && !rows.length ? (
            <LoadError error={entries.error} onRetry={() => entries.refetch()} />
          ) : rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">{filtered ? "با این فیلترها تراکنشی پیدا نشد." : "تو این بازه تراکنشی نیست."}</p>
          ) : (
            <table aria-busy={entries.isFetching} className={cn("w-full border-collapse transition-opacity", entries.isFetchingNextPage && "opacity-60")}>
              <caption className="sr-only">تراکنش‌های خزانه</caption>
              <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
                <tr className="border-b border-line">
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">
                    شرح
                  </th>
                  <th scope="col" className="hidden w-32 px-4 py-2.5 text-start font-medium lg:table-cell">
                    کاربر
                  </th>
                  <th scope="col" className="hidden w-40 px-4 py-2.5 text-start font-medium lg:table-cell">
                    زمان
                  </th>
                  <th scope="col" className="w-24 px-4 py-2.5 text-end font-medium">
                    مقدار
                  </th>
                  <th scope="col" className="hidden w-24 px-4 py-2.5 text-end font-medium lg:table-cell">
                    مانده
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <EntryRow key={e.id} entry={e} />
                ))}
              </tbody>
            </table>
          )}
          <CursorPagination
            index={index}
            size={TREASURY_ENTRIES_PAGE_SIZE}
            count={rows.length}
            hasNext={index < loaded - 1 || !!entries.hasNextPage}
            busy={entries.isFetchingNextPage}
            onPage={go}
          />
        </Card>
      </section>
    </AdminPage>
  );
}

function SelectField({
  label,
  allLabel,
  value,
  options,
  formatOption,
  onChange,
  className,
}: {
  label: string;
  allLabel: string;
  value: string;
  options: string[];
  formatOption?: (v: string) => string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <Label htmlFor={id} className={LABEL}>
        {label}
      </Label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-full appearance-none rounded-md border border-line bg-surface ps-3.5 pe-9 text-[13px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <option value="">{allLabel}</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {formatOption ? formatOption(o) : o}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      </div>
    </div>
  );
}

function Credit({ value, className }: { value: number; className?: string }) {
  return <span className={cn("font-display font-bold tabular-nums", value > 0 ? "text-live" : "text-muted-foreground", className)}>{formatNumber(value)}</span>;
}

function Debit({ value, className }: { value: number; className?: string }) {
  return <span className={cn("font-display font-bold tabular-nums", value > 0 ? "text-foreground" : "text-muted-foreground", className)}>{formatNumber(value)}</span>;
}

function KindRow({ item: k, showCurrency }: { item: AdminTreasuryKindTotal; showCurrency: boolean }) {
  return (
    <tr className="border-t border-line first:border-t-0">
      <td className="px-4 py-2.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span title={k.kind} className="text-[13px] font-semibold">
            {kindLabel(k.kind)}
          </span>
          {showCurrency && (
            <bdi title={k.currency} className="text-[11px] text-muted-foreground">
              {currencyLabel(k.currency)}
            </bdi>
          )}
          {!k.isAppFlow && (
            <span title="خارج از جریان اپ" className="rounded-full border border-dashed border-line-strong px-2 py-px text-[11px] text-muted-foreground">
              بیرون اپ
            </span>
          )}
        </span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] text-muted-foreground lg:hidden">
          <span>
            افزایش <Credit value={k.credited} className="text-[13px]" />
          </span>
          <span>
            کاهش <Debit value={k.debited} className="text-[13px]" />
          </span>
          <span>{formatNumber(k.entryCount)} تراکنش</span>
        </span>
      </td>
      <td className="hidden px-4 py-2.5 text-end text-[12px] text-muted-foreground lg:table-cell">{formatNumber(k.entryCount)}</td>
      <td className="hidden px-4 py-2.5 text-end lg:table-cell">
        <Credit value={k.credited} className="text-[14px]" />
      </td>
      <td className="hidden px-4 py-2.5 text-end lg:table-cell">
        <Debit value={k.debited} className="text-[14px]" />
      </td>
      <td className="px-4 py-2.5 text-end">
        <Amount value={k.net} className="text-[14px]" />
      </td>
    </tr>
  );
}

function DayRow({ day: d, showCurrency }: { day: AdminTreasuryDayTotal; showCurrency: boolean }) {
  return (
    <tr className="border-t border-line first:border-t-0">
      <td className="px-4 py-2.5">
        <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-[13px] font-semibold">{faDate(d.date)}</span>
          {showCurrency && (
            <bdi title={d.currency} className="text-[11px] text-muted-foreground">
              {currencyLabel(d.currency)}
            </bdi>
          )}
        </span>
        <span className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[11px] text-muted-foreground lg:hidden">
          <span>
            افزایش <Credit value={d.credited} className="text-[13px]" />
          </span>
          <span>
            کاهش <Debit value={d.debited} className="text-[13px]" />
          </span>
          <span>{formatNumber(d.entryCount)} تراکنش</span>
        </span>
      </td>
      <td className="hidden px-4 py-2.5 text-end text-[12px] text-muted-foreground lg:table-cell">{formatNumber(d.entryCount)}</td>
      <td className="hidden px-4 py-2.5 text-end lg:table-cell">
        <Credit value={d.credited} className="text-[14px]" />
      </td>
      <td className="hidden px-4 py-2.5 text-end lg:table-cell">
        <Debit value={d.debited} className="text-[14px]" />
      </td>
      <td className="px-4 py-2.5 text-end">
        <Amount value={d.net} className="text-[14px]" />
      </td>
    </tr>
  );
}

function EntryRow({ entry: e }: { entry: AdminTreasuryEntry }) {
  const shortId = e.userId.length > 8 ? `${e.userId.slice(0, 8)}…` : e.userId;
  const at = when.format(new Date(e.occurredAtUtc));
  return (
    <tr className="border-t border-line transition-colors first:border-t-0 hover:bg-surface-hover">
      <td className="px-4 py-3">
        <span className="block text-[15px] leading-6 font-semibold">{e.title}</span>
        <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
          <bdi title={e.kind}>{kindLabel(e.kind)}</bdi>
          <span aria-hidden="true">•</span>
          <bdi title={e.currency}>{currencyLabel(e.currency)}</bdi>
          {e.context && (
            <>
              <span aria-hidden="true">•</span>
              <span title={e.context} className="line-clamp-1 min-w-0 [overflow-wrap:anywhere]">
                {e.context}
              </span>
            </>
          )}
        </span>
        <span className="mt-1 block text-[11px] text-muted-foreground lg:hidden">
          <time dateTime={e.occurredAtUtc}>{at}</time>
          <span aria-hidden="true"> • </span>
          کاربر{" "}
          <bdi lang="en" dir="ltr" title={e.userId} className="font-mono">
            {shortId}
          </bdi>
        </span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <bdi lang="en" dir="ltr" title={e.userId} className="font-mono text-[12px] text-muted-foreground select-all">
          {shortId}
        </bdi>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <time dateTime={e.occurredAtUtc} className="text-[12px] text-muted-foreground">
          {at}
        </time>
      </td>
      <td className="px-4 py-3 text-end whitespace-nowrap">
        <Amount value={e.amount} className="block text-[16px] leading-6" />
        <span className="mt-0.5 block text-[11px] text-muted-foreground lg:hidden">مانده {formatNumber(e.balanceAfter)}</span>
      </td>
      <td className="hidden px-4 py-3 text-end lg:table-cell">
        <span className="font-display text-[14px] font-semibold tabular-nums">{formatNumber(e.balanceAfter)}</span>
      </td>
    </tr>
  );
}
