"use client";

import { useRef, useState } from "react";
import { ChevronRight, Search, Swords, X, Zap } from "lucide-react";

import { TeamCrest } from "@/components/footon/team-crest";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminErrorText, type AdminMatch } from "@/lib/admin/api";
import { MATCHES_PAGE_SIZE, useAdminMatches, useSetMatchBoost, useSignOutOn401, useTeamBadge } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatBoost, formatNumber, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Pagination } from "./kit";
import { ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";

/** The multiplier a boosted match can have: whole numbers from 2x to 10x. */
const MIN_BOOST = 2;
const MAX_BOOST = 10;
/** What a boost starts at when you switch it on without choosing one. */
const DEFAULT_BOOST = 2;

const STATUS_FA: Record<string, string> = {
  scheduled: "برنامه‌ریزی‌شده",
  notstarted: "شروع نشده",
  upcoming: "پیش رو",
  live: "زنده",
  inplay: "زنده",
  halftime: "بین دو نیمه",
  finished: "تموم‌شده",
  fulltime: "تموم‌شده",
  postponed: "عقب افتاده",
  cancelled: "لغو شده",
  canceled: "لغو شده",
  suspended: "متوقف",
};

const statusLabel = (s: string) => STATUS_FA[s.toLowerCase().replace(/[\s_-]/g, "")] ?? s;
const isLive = (s: string) => ["live", "inplay", "halftime"].includes(s.toLowerCase().replace(/[\s_-]/g, ""));

const dayFmt = new Intl.DateTimeFormat("fa-IR", { weekday: "short", day: "numeric", month: "long", timeZone: "Asia/Tehran" });
const timeFmt = new Intl.DateTimeFormat("fa-IR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Tehran" });

/** Kickoff in Tehran time, as the app's players see it. */
function When({ iso }: { iso: string }) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return <span>—</span>;
  return (
    <>
      <span className="block text-[14px]">{dayFmt.format(d)}</span>
      <span className="block font-display text-xs font-bold text-muted-foreground">{timeFmt.format(d)}</span>
    </>
  );
}

/** Live is amber (it means "now"); everything else is a quiet word. The word always shows, never colour alone. */
function StatusPill({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        isLive(status) ? "border-live/40 bg-live-soft text-live" : "border-line-strong bg-surface-2 text-muted-foreground",
      )}
    >
      {isLive(status) && <span aria-hidden="true" className="size-1.5 animate-live-pulse rounded-full bg-live" />}
      {statusLabel(status)}
    </span>
  );
}

/** Amber because a boost is a boost; it pays coins, never points. */
function Boost({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-muted-foreground">عادی</span>;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-live-soft px-2.5 py-0.5 font-display text-[13px] font-bold text-live">
      <Zap className="size-3.5" aria-hidden="true" />
      {formatBoost(value)}
    </span>
  );
}

/** One side of a fixture: its crest (looked up by name; the code until it loads or when there is none) and its name. */
function Side({ name }: { name: string }) {
  const badge = useTeamBadge(name).data;
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TeamCrest code={(badge?.code ?? name.slice(0, 3)).toUpperCase()} logo={badge?.logo ?? undefined} size="sm" />
      <span className="truncate">{name}</span>
    </span>
  );
}

const matchup = (m: AdminMatch) => `${m.homeTeam} ، ${m.awayTeam}`;

/** Every match from the football feed: search and page on the server; the one thing edited here is the boost (2x to 10x). */
export function MatchesAdmin() {
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  const [at, setAt] = useState({ key: search, page: 1 });
  const page = at.key === search ? at.page : 1;
  const list = useAdminMatches({ search, page });
  const [editing, setEditing] = useState<AdminMatch | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.totalCount ?? 0;
  const paged = {
    page,
    pages: Math.max(1, Math.ceil(total / MATCHES_PAGE_SIZE)),
    size: MATCHES_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key: search, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };

  return (
    <AdminPage title="بازی‌ها" note="بازی‌ها را پیدا کن و مشخص کن کدوم‌ها «ضریب‌دار» باشن و ضریبشون چنده (از ۲ تا ۱۰ برابر). برد درست توی این بازی‌ها سکهٔ بیشتری میده، امتیاز همون می‌مونه.">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم تیم" aria-label="جستجوی بازی" className="ps-10 pe-11" />
          {q && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {list.data && (
          <p className="text-xs text-muted-foreground lg:ms-auto" aria-live="polite">
            <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> بازی
          </p>
        )}
      </div>

      <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
        {list.isPending ? (
          <ListSkeleton rows={10} />
        ) : list.isError && !list.data ? (
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">{search ? `بازی‌ای با «${search}» پیدا نشد.` : "هنوز بازی‌ای نیومده."}</p>
        ) : (
          <table aria-busy={list.isFetching} className={cn("w-full border-collapse transition-opacity", list.isPlaceholderData && "opacity-60")}>
            <caption className="sr-only">بازی‌ها</caption>
            <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
              <tr className="border-b border-line">
                <th scope="col" className="px-4 py-2.5 text-start font-medium">بازی</th>
                <th scope="col" className="hidden w-[20%] px-4 py-2.5 text-start font-medium lg:table-cell">زمان شروع</th>
                <th scope="col" className="hidden w-36 px-4 py-2.5 text-start font-medium lg:table-cell">وضعیت</th>
                <th scope="col" className="w-28 px-4 py-2.5 text-start font-medium">ضریب بازی</th>
                <th scope="col" className="hidden w-12 px-4 py-2.5 lg:table-cell"><span className="sr-only">ویرایش</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <Row key={m.id} match={m} onEdit={() => setEditing(m)} />
              ))}
            </tbody>
          </table>
        )}
        <Pagination paged={paged} />
      </Card>
      {editing && <BoostSheet key={editing.id} match={editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

/** A row opens the editor; the switch turns the boost on (starting at 2x) or off in place. */
function Row({ match: m, onEdit }: { match: AdminMatch; onEdit: () => void }) {
  const set = useSetMatchBoost();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(set.error);
  const toggle = (on: boolean) =>
    set.mutate(
      { id: m.id, boost: on ? DEFAULT_BOOST : null },
      { onSuccess: () => notify(on ? "بازی ضریب‌دار شد" : "بازی دوباره عادی شد"), onError: (e) => notify(adminErrorText(e)) },
    );
  return (
    <tr onClick={onEdit} className="cursor-pointer border-t border-line transition-colors first:border-t-0 hover:bg-surface-hover">
      <td className="min-w-0 px-4 py-3">
        <button
          type="button"
          onClick={(e) => (e.stopPropagation(), onEdit())}
          aria-label={`ویرایش بازی ${matchup(m)}`}
          className="flex max-w-full items-center gap-2 rounded-sm text-start text-[15px] font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          <Side name={m.homeTeam} />
          <Swords className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <Side name={m.awayTeam} />
        </button>
        {/* phones fold time and status under the names */}
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground lg:hidden">
          <span>
            {dayFmt.format(new Date(m.kickoffUtc))} • {timeFmt.format(new Date(m.kickoffUtc))}
          </span>
          <StatusPill status={m.status} />
        </span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell"><When iso={m.kickoffUtc} /></td>
      <td className="hidden px-4 py-3 lg:table-cell"><StatusPill status={m.status} /></td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <span className="flex items-center justify-end gap-2.5 lg:justify-start">
          <Switch checked={m.boost !== null} disabled={set.isPending} onCheckedChange={toggle} aria-label={`ضریب‌دار بودن بازی: ${matchup(m)}`} />
          <span className="hidden min-w-12 lg:block"><Boost value={m.boost} /></span>
        </span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
      </td>
    </tr>
  );
}

/** One match: on/off and the multiplier. The server decides what's allowed; its refusal shows under Save. */
function BoostSheet({ match: m, onClose }: { match: AdminMatch; onClose: () => void }) {
  const [on, setOn] = useState(m.boost !== null);
  const [value, setValue] = useState(String(m.boost ?? DEFAULT_BOOST));
  const set = useSetMatchBoost();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(set.error);

  const latin = toLatinDigits(value).trim();
  const parsed = Number(latin);
  const valueOk = /^\d+$/.test(latin) && parsed >= MIN_BOOST && parsed <= MAX_BOOST;
  const next = on ? (valueOk ? parsed : undefined) : null;
  const changed = next !== undefined && next !== m.boost;

  const save = () => {
    if (next === undefined) return;
    set.mutate({ id: m.id, boost: next }, { onSuccess: () => (notify("بازی ذخیره شد"), onClose()) });
  };

  return (
    <ServerSheet
      open
      title={matchup(m)}
      description={`لیگ شمارهٔ ${formatNumber(m.competitionId)} • ${statusLabel(m.status)}`}
      onClose={onClose}
      error={set.isError ? adminErrorText(set.error) : null}
      footer={
        <SaveButton busy={set.isPending} disabled={!changed} onClick={save}>
          ذخیره
        </SaveButton>
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted-foreground">زمان شروع (وقت تهران)</span>
        <p className="rounded-md border border-line bg-surface-2 px-3.5 py-3"><When iso={m.kickoffUtc} /></p>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-3.5 py-3">
        <span>
          <span className="block text-[15px] font-semibold">بازی ضریب‌دار</span>
          <span className="block text-xs text-muted-foreground">سکهٔ پیش‌بینی درست چند برابر میشه.</span>
        </span>
        <Switch checked={on} onCheckedChange={setOn} />
      </label>
      {on && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`boost-${m.id}`} className="text-[13px] font-medium text-muted-foreground">ضریب</label>
          <div className="flex gap-2" role="group" aria-label="ضریب‌های رایج">
            {[2, 3, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={valueOk && parsed === n}
                onClick={() => setValue(String(n))}
                className={cn(
                  "flex h-11 flex-1 items-center justify-center rounded-md border font-display text-[15px] font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  valueOk && parsed === n ? "border-primary-line bg-primary-soft text-primary" : "border-line-strong bg-surface-2 text-muted-foreground hover:text-foreground",
                )}
              >
                {formatBoost(n)}
              </button>
            ))}
          </div>
          <Input id={`boost-${m.id}`} value={value} onChange={(e) => setValue(e.target.value)} inputMode="numeric" dir="ltr" aria-invalid={!valueOk} className="text-start" />
          <p className="text-xs text-muted-foreground">{valueOk ? "یه عدد صحیح بین ۲ تا ۱۰." : "یه عدد صحیح بین ۲ تا ۱۰ بنویس، مثلاً ۳."}</p>
        </div>
      )}
    </ServerSheet>
  );
}
