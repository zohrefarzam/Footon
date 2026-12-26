"use client";

import { useId, useRef, useState } from "react";
import {
  Check,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Clock,
  FileSpreadsheet,
  Globe,
  Loader2,
  Plus,
  Search,
  Settings2,
  Upload,
  X,
} from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  adminErrorText,
  type AdminQuestion,
  type AdminQuestionImport,
  type AdminQuizSettings,
  type QuestionFields,
} from "@/lib/admin/api";
import {
  QUESTIONS_PAGE_SIZE,
  QUESTION_ENGAGEMENT_PAGE_SIZE,
  useAdminQuestions,
  useCreateQuestion,
  useDeleteQuestion,
  useImportQuestions,
  useQuestionEngagement,
  useQuestionEngagementRows,
  useQuestionSettings,
  useSaveQuestion,
  useSaveQuestionSettings,
  useSignOutOn401,
  type EngagementRange,
} from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { faDigits, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, NumberField, Pagination } from "./kit";
import { ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";
import { StatusFilter, type Status } from "./status-filter";

const ACTIVE: Record<Status, boolean | null> = { all: null, on: true, off: false };
const DEFAULT_ZONE = "Asia/Tehran";
const FALLBACK_ZONES = ["Asia/Tehran", "UTC", "Asia/Dubai", "Europe/Istanbul", "Europe/London", "Europe/Berlin", "America/New_York"];
const ZONES: string[] = (() => {
  try {
    const supported = (Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.("timeZone");
    return supported?.length ? supported : FALLBACK_ZONES;
  } catch {
    return FALLBACK_ZONES;
  }
})();

/** YYYY-MM-DD, `daysAgo` days back in `tz` (an invalid zone falls back to Tehran). */
function zoneDay(tz: string, daysAgo = 0) {
  const date = new Date(Date.now() - daysAgo * 86_400_000);
  const fmt = (zone: string) => new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = fmt(tz);
  } catch {
    parts = fmt(DEFAULT_ZONE);
  }
  const at = (type: "year" | "month" | "day") => parts.find((p) => p.type === type)?.value ?? "";
  return `${at("year")}-${at("month")}-${at("day")}`;
}

/** shortcut: the API's `rightRate` is a 0–1 fraction; a value above 1 is read as percent, drop the branch once documented. */
const ratePercent = (rate: number) => Math.min(100, Math.max(0, rate > 1 ? rate : rate * 100));

/** `updatedAtUtc` may arrive without a zone; `Date` would read that as local time. */
function changedAt(iso: string) {
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(d.getTime()) ? "—" : new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(d);
}

/** Every daily question on the backend: schedule and reward up top, the questions, then how players took part. */
export function QuestionsAdmin() {
  const [status, setStatus] = useState<Status>("all");
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  const [at, setAt] = useState({ key: `${status}|${search}`, page: 1 });
  const key = `${status}|${search}`;
  const page = at.key === key ? at.page : 1;
  const list = useAdminQuestions({ search, active: ACTIVE[status], page });
  const settings = useQuestionSettings();
  const [editing, setEditing] = useState<AdminQuestion | "new" | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const paged = {
    page,
    pages: Math.max(1, Math.ceil(total / QUESTIONS_PAGE_SIZE)),
    size: QUESTIONS_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };

  return (
    <AdminPage
      title="سؤال روز"
      note="سؤال‌های روز رو بنویس، جایزه و نوبت‌هاش رو تنظیم کن و ببین بازیکن‌ها چطور جواب می‌دن."
      action={
        <Button size="lg" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          سؤال تازه
        </Button>
      }
    >
      <QuizHero settings={settings} onSettings={() => setSettingsOpen(true)} />

      <section aria-labelledby="questions-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 id="questions-heading" className="text-[15px] font-semibold">
            سؤال‌ها
          </h2>
          {list.data && (
            <span className="text-xs text-muted-foreground" aria-live="polite">
              <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> سؤال
            </span>
          )}
          <Button variant="secondary" className="ms-auto" onClick={() => setImportOpen(true)}>
            <Upload aria-hidden="true" />
            ورود گروهی
          </Button>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative lg:w-full lg:max-w-sm">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="توی متن سؤال بگرد" aria-label="جستجوی سؤال" className="ps-10 pe-11" />
            {q && (
              <button
                type="button"
                aria-label="پاک کردن جستجو"
                onClick={() => setQ("")}
                className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <StatusFilter value={status} onChange={setStatus} />
        </div>

        <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
          {list.isPending ? (
            <ListSkeleton rows={6} />
          ) : list.isError && !list.data ? (
            <LoadError error={list.error} onRetry={() => list.refetch()} />
          ) : rows.length === 0 ? (
            <EmptyQuestions filtered={!!search || status !== "all"} />
          ) : (
            <ul aria-busy={list.isFetching} className={cn("transition-opacity", list.isPlaceholderData && "opacity-60")}>
              {rows.map((item) => (
                <QuestionRow key={item.id} item={item} onEdit={() => setEditing(item)} />
              ))}
            </ul>
          )}
          <Pagination paged={paged} />
        </Card>
      </section>

      <Engagement tz={settings.data?.timeZoneId || DEFAULT_ZONE} />

      {editing && <QuestionSheet key={editing === "new" ? "new" : editing.id} question={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {settingsOpen && settings.data && <SettingsSheet settings={settings.data} onClose={() => setSettingsOpen(false)} />}
      {importOpen && <ImportSheet onClose={() => setImportOpen(false)} />}
    </AdminPage>
  );
}

/** The day's plan as a pitch-lit board: round times, the timezone and what a right answer pays. */
function QuizHero({ settings, onSettings }: { settings: ReturnType<typeof useQuestionSettings>; onSettings: () => void }) {
  const s = settings.data;
  return (
    <section aria-labelledby="quiz-plan" className="floodlight relative isolate overflow-hidden rounded-[22px] border border-line-strong p-4 lg:p-6">
      <PitchMarkings variant="centre" className="-z-10 opacity-60" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="quiz-plan" className="text-[15px] font-semibold">
            برنامهٔ روز
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">هر نوبت یه دور سؤال باز می‌کنه.</p>
        </div>
        <Button variant="secondary" size="sm" disabled={!s} onClick={onSettings}>
          <Settings2 aria-hidden="true" />
          تنظیمات
        </Button>
      </div>

      {settings.isPending ? (
        <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between" aria-busy="true" aria-label="دارم می‌گیرم">
          <Skeleton className="h-11 w-64" />
          <Skeleton className="h-16 w-48" />
        </div>
      ) : settings.isError ? (
        <LoadError error={settings.error} onRetry={() => settings.refetch()} />
      ) : s ? (
        <div className="mt-5 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">نوبت‌های روز</p>
            {s.slots.length ? (
              <ol className="mt-2 flex flex-wrap items-center gap-2">
                {s.slots.map((slot) => (
                  <li key={slot} className="flex h-11 items-center gap-2 rounded-full border border-line-raised bg-surface-2/90 px-4 font-display text-[17px] font-bold">
                    <Clock className="size-4 text-live" aria-hidden="true" />
                    {faDigits(slot)}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 inline-flex h-11 items-center rounded-full border border-dashed border-line-strong px-4 text-[13px] text-muted-foreground">
                هنوز نوبتی تنظیم نشده. از «تنظیمات» اضافه‌شون کن.
              </p>
            )}
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Globe className="size-3.5" aria-hidden="true" />
                وقت <bdi lang="en" dir="ltr" className="font-mono text-[11px] text-foreground">{s.timeZoneId}</bdi>
              </span>
              <span aria-hidden="true">•</span>
              <span>{formatNumber(s.slots.length)} نوبت در روز</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3.5 rounded-2xl border border-line-raised bg-surface-2/90 px-4 py-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-live-soft" aria-hidden="true">
              <Coin className="size-6 text-[13px]" />
            </span>
            <div>
              <p className="font-display text-[30px] leading-none font-bold text-live">
                {formatNumber(s.coinsPerCorrectAnswer)}
                <span className="sr-only"> سکه</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">جایزهٔ هر جواب درست</p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function EmptyQuestions({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-surface-2 text-muted-foreground" aria-hidden="true">
        <CircleHelp className="size-5" />
      </span>
      <p className="text-[15px] font-semibold">{filtered ? "با این فیلترها سؤالی پیدا نشد." : "هنوز سؤالی نیومده."}</p>
      <p className="max-w-sm text-[13px] text-muted-foreground">
        {filtered ? "جستجو یا وضعیت را عوض کن." : "از «سؤال تازه» شروع کن، یا فایل سؤال‌ها را با «ورود گروهی» بریز داخل."}
      </p>
    </div>
  );
}

/** One divided row: the question with its options (the right one marked), opens the editor; the switch turns it on or off in place. */
function QuestionRow({ item, onEdit }: { item: AdminQuestion; onEdit: () => void }) {
  const save = useSaveQuestion();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(save.error);
  const toggle = (on: boolean) =>
    save.mutate(
      { id: item.id, fields: { text: item.text, options: item.options, correctOption: item.correctOption, isActive: on } },
      { onSuccess: () => notify(on ? "سؤال روشن شد" : "سؤال خاموش شد") },
    );
  return (
    <li className="flex items-center gap-3 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`ویرایش سؤال: ${item.text}`}
        className="flex min-w-0 flex-1 flex-col gap-2 rounded-sm text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
      >
        <span className={cn("line-clamp-2 text-[15px] leading-6 font-semibold", !item.isActive && "text-muted-foreground")}>{item.text}</span>
        <span className="flex flex-wrap gap-1.5">
          {item.options.map((option, i) => {
            const right = i === item.correctOption;
            return (
              <span
                key={i}
                className={cn(
                  "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs",
                  right ? "border-primary-line bg-primary-soft font-semibold text-primary" : "border-line-strong bg-surface-2 text-muted-foreground",
                  !item.isActive && "opacity-70",
                )}
              >
                {right && <Check className="size-3 shrink-0" strokeWidth={3} aria-hidden="true" />}
                <span className="truncate">{option}</span>
                {right && <span className="sr-only">(جواب درست)</span>}
              </span>
            );
          })}
        </span>
      </button>
      <span className="flex shrink-0 items-center gap-1.5">
        <Switch checked={item.isActive} disabled={save.isPending} onCheckedChange={toggle} aria-label={`فعال بودن سؤال: ${item.text}`} />
        <ChevronRight className="hidden size-4 text-muted-foreground lg:block rtl:rotate-180" aria-hidden="true" />
      </span>
    </li>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="bg-surface px-4 py-4">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1.5 font-display text-[28px] leading-none font-bold">{value}</dd>
      <dd className="mt-1.5 text-xs text-muted-foreground">{sub}</dd>
    </div>
  );
}

/** How players took part over a range of days: the totals, then each question's right rate. */
function Engagement({ tz }: { tz: string }) {
  const [range, setRange] = useState<EngagementRange>(() => ({ from: zoneDay(tz, 6), to: zoneDay(tz, 0) }));
  const fromId = useId();
  const toId = useId();
  const summary = useQuestionEngagement(range);
  const key = `${range.from}|${range.to}`;
  const [at, setAt] = useState({ key, page: 1 });
  const page = at.key === key ? at.page : 1;
  const rowsQ = useQuestionEngagementRows(range, page);
  const rows = rowsQ.data?.items ?? [];
  const total = rowsQ.data?.total ?? 0;
  const rowsPaged = {
    page,
    pages: Math.max(1, Math.ceil(total / QUESTION_ENGAGEMENT_PAGE_SIZE)),
    size: QUESTION_ENGAGEMENT_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => setAt({ key, page: p }),
  };
  const days = (n: number) => setRange({ from: zoneDay(tz, n - 1), to: zoneDay(tz, 0) });
  const s = summary.data;

  return (
    <section aria-labelledby="engagement-heading" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="engagement-heading" className="text-[15px] font-semibold">
            آمار شرکت
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">چند نفر سؤال‌ها را دیدن و چند درصد درست جواب دادن.</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <Label htmlFor={fromId} className="text-[11px] font-normal text-muted-foreground">
              از
            </Label>
            <Input
              id={fromId}
              type="date"
              dir="ltr"
              value={range.from}
              max={range.to}
              onChange={(e) => e.target.value && setRange((r) => ({ from: e.target.value, to: e.target.value > r.to ? e.target.value : r.to }))}
              className="h-11 w-[148px] px-3 font-display text-[13px]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor={toId} className="text-[11px] font-normal text-muted-foreground">
              تا
            </Label>
            <Input
              id={toId}
              type="date"
              dir="ltr"
              value={range.to}
              min={range.from}
              onChange={(e) => e.target.value && setRange((r) => ({ from: e.target.value < r.from ? e.target.value : r.from, to: e.target.value }))}
              className="h-11 w-[148px] px-3 font-display text-[13px]"
            />
          </div>
          <Button variant="secondary" size="sm" className="h-11 px-4" onClick={() => days(7)}>
            {formatNumber(7)} روز اخیر
          </Button>
          <Button variant="secondary" size="sm" className="h-11 px-4" onClick={() => days(30)}>
            {formatNumber(30)} روز اخیر
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        {summary.isPending ? (
          <div className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4" aria-busy="true" aria-label="دارم می‌گیرم">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-2.5 bg-surface px-4 py-4">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-7 w-14" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
        ) : summary.isError && !s ? (
          <LoadError error={summary.error} onRetry={() => summary.refetch()} />
        ) : s ? (
          <dl className={cn("grid grid-cols-2 gap-px bg-line transition-opacity lg:grid-cols-4", summary.isPlaceholderData && "opacity-60")}>
            <Stat label="سؤالِ دیده‌شده" value={formatNumber(s.served)} sub={`${formatNumber(s.roundsOpened)} دور باز شده`} />
            <Stat label="جواب داده‌شده" value={formatNumber(s.answered)} sub={`${formatNumber(s.correct)} جواب درست`} />
            <Stat label="نرخ درستی" value={formatPercent(ratePercent(s.rightRate))} sub={`${formatNumber(s.roundsCompleted)} از ${formatNumber(s.roundsOpened)} دور تموم شده`} />
            <Stat label="بازیکن یکتا" value={formatNumber(s.uniquePlayers)} sub="توی این بازه" />
          </dl>
        ) : null}

        <div className="flex items-center gap-2 border-t border-line px-4 pt-3.5 pb-2">
          <h3 className="text-[13px] font-medium text-muted-foreground">سؤال‌ها به تفکیک</h3>
          {rowsQ.data && (
            <span className="ms-auto text-xs text-muted-foreground">
              <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> سؤال
            </span>
          )}
        </div>
        {rowsQ.isPending ? (
          <ListSkeleton rows={QUESTION_ENGAGEMENT_PAGE_SIZE} />
        ) : rowsQ.isError && !rows ? (
          <LoadError error={rowsQ.error} onRetry={() => rowsQ.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">تو این بازه سؤالی نمایش داده نشده.</p>
        ) : (
          <ul aria-busy={rowsQ.isFetching} className={cn("transition-opacity", rowsQ.isPlaceholderData && "opacity-60")}>
            {rows.map((r) => {
              const pct = ratePercent(r.rightRate);
              return (
                <li key={r.questionId} className="flex items-start gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-line">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-2 text-[14px] font-medium">
                      <span className="truncate">{r.text}</span>
                      {!r.isActive && <span className="shrink-0 rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] font-normal text-muted-foreground">خاموش</span>}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatNumber(r.served)} بار دیده شد • {formatNumber(r.answered)} جواب • {formatNumber(r.correct)} درست
                    </p>
                  </div>
                  <div className="w-28 shrink-0 text-end">
                    <p className="font-display text-[16px] font-bold">{formatPercent(pct)}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-track" role="img" aria-label={`نرخ درستی: ${formatPercent(pct)}`}>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination paged={rowsPaged} />
      </Card>
    </section>
  );
}

function TextAreaField({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <textarea
        id={id}
        rows={3}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[96px] w-full resize-y rounded-md border border-input bg-surface px-3.5 py-3 text-[15px] leading-7 font-medium text-foreground outline-none transition-[border-color,box-shadow] placeholder:text-subtle focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30"
      />
    </div>
  );
}

type Draft = { text: string; options: string[]; correctOption: number; isActive: boolean };

/** New or existing question: text, at least two options with the right one marked, and whether it's on. */
function QuestionSheet({ question, onClose }: { question: AdminQuestion | null; onClose: () => void }) {
  const isNew = question === null;
  const [d, setD] = useState<Draft>(() => {
    const options = Array.from({ length: 4 }, (_, i) => question?.options[i] ?? "");
    const correct = question ? Math.min(Math.max(question.correctOption, 0), options.length - 1) : 0;
    return { text: question?.text ?? "", options, correctOption: correct, isActive: question?.isActive ?? true };
  });
  const [sure, setSure] = useState(false);
  const group = useId();
  const create = useCreateQuestion();
  const update = useSaveQuestion();
  const remove = useDeleteQuestion();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(create.error);
  useSignOutOn401(update.error);
  useSignOutOn401(remove.error);
  const op = [create, update, remove].find((m) => m.isError);

  const setField = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((prev) => ({ ...prev, [k]: v }));
  const setOption = (i: number, v: string) => setD((prev) => ({ ...prev, options: prev.options.map((o, j) => (j === i ? v : o)) }));

  const clean: QuestionFields = {
    text: d.text.trim(),
    options: d.options.map((o) => o.trim()),
    correctOption: d.correctOption,
    isActive: d.isActive,
  };
  const missing = !clean.text
    ? "متن سؤال را بنویس."
    : clean.options.length !== 4 || clean.options.some((o) => !o)
      ? "هر ۴ گزینه باید متن داشته باشن."
      : new Set(clean.options).size !== clean.options.length
        ? "دو گزینهٔ تکراری نمی‌شه."
        : null;
  const changed =
    !question ||
    clean.text !== question.text ||
    clean.correctOption !== question.correctOption ||
    clean.isActive !== question.isActive ||
    clean.options.length !== question.options.length ||
    clean.options.some((o, i) => o !== question.options[i]);

  const done = (text: string) => ({ onSuccess: () => (notify(text), onClose()) });
  const save = () => {
    if (missing) return;
    if (isNew) create.mutate(clean, done("سؤال ساخته شد"));
    else update.mutate({ id: question.id, fields: clean }, done("سؤال ذخیره شد"));
  };
  const busy = create.isPending || update.isPending || remove.isPending;

  return (
    <ServerSheet
      open
      title={isNew ? "سؤال تازه" : "ویرایش سؤال"}
      description="جواب درست را با دکمهٔ کنار گزینه علامت بزن. سؤال خاموش به بازیکن‌ها نشان داده نمی‌شود."
      onClose={onClose}
      error={op ? adminErrorText(op.error) : null}
      footer={
        <>
          <SaveButton busy={create.isPending || update.isPending} disabled={!!missing || !changed || remove.isPending} onClick={save}>
            {isNew ? "ساختن سؤال" : "ذخیره"}
          </SaveButton>
          {!isNew && (
            <Button variant="destructive" disabled={busy} onClick={() => (sure ? remove.mutate(question.id, done("سؤال حذف شد")) : setSure(true))}>
              {sure ? "مطمئنی؟ حذف کن" : "حذف"}
            </Button>
          )}
        </>
      }
    >
      {question && (
        <p className="-mt-1 text-xs text-muted-foreground">
          آخرین تغییر: <span className="text-foreground">{changedAt(question.updatedAtUtc)}</span>
        </p>
      )}
      <TextAreaField label="متن سؤال" value={d.text} onChange={(v) => setField("text", v)} placeholder="مثل: «کدوم تیم این فصل بیشتر گل زده؟»" />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 flex w-full flex-wrap items-center justify-between gap-2 text-[13px] font-medium text-muted-foreground">
          گزینه‌ها ({faDigits(4)} تا)
          <span className="text-[11px] font-normal">دکمهٔ کنار گزینهٔ درست را روشن کن</span>
        </legend>
        <ol className="flex flex-col gap-2">
          {d.options.map((option, i) => {
            const right = d.correctOption === i;
            return (
              <li key={i} className="flex items-center gap-2">
                <label
                  className={cn(
                    "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors duration-200 focus-within:ring-[3px] focus-within:ring-ring/60",
                    right ? "border-primary-line bg-primary-soft" : "border-line-strong bg-surface-2 hover:bg-surface-3",
                  )}
                >
                  <input type="radio" name={group} checked={right} onChange={() => setField("correctOption", i)} className="sr-only" />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full border",
                      right ? "border-primary bg-primary text-primary-foreground" : "border-dim-strong text-transparent",
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <span className="sr-only">جواب درست: گزینهٔ {formatNumber(i + 1)}</span>
                </label>
                <Input
                  value={option}
                  aria-label={`متن گزینهٔ ${formatNumber(i + 1)}`}
                  placeholder={`گزینهٔ ${formatNumber(i + 1)}`}
                  onChange={(e) => setOption(i, e.target.value)}
                />
              </li>
            );
          })}
        </ol>
      </fieldset>
      <label className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-3.5 py-3">
        <span>
          <span className="block text-[15px] font-semibold">روشن باشه</span>
          <span className="block text-xs text-muted-foreground">خاموش بمونه توی نوبت‌ها نمیاد.</span>
        </span>
        <Switch checked={d.isActive} onCheckedChange={(v) => setField("isActive", v)} aria-label="روشن بودن سؤال" />
      </label>
      {missing && <p className="text-xs text-muted-foreground">{missing}</p>}
    </ServerSheet>
  );
}

/** Reward, round times and timezone of the daily quiz. */
function SettingsSheet({ settings, onClose }: { settings: AdminQuizSettings; onClose: () => void }) {
  const [coins, setCoins] = useState(settings.coinsPerCorrectAnswer);
  const [slots, setSlots] = useState<string[]>([...settings.slots]);
  const [tz, setTz] = useState(settings.timeZoneId);
  const [newSlot, setNewSlot] = useState("12:00");
  const save = useSaveQuestionSettings();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(save.error);
  const zoneId = useId();
  const zoneList = useId();

  const clean: AdminQuizSettings = {
    coinsPerCorrectAnswer: coins,
    slots: [...new Set(slots.map((x) => x.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    timeZoneId: tz.trim(),
  };
  const missing = !clean.timeZoneId ? "منطقهٔ زمانی را بنویس؛ مثل Asia/Tehran." : null;
  const changed =
    clean.coinsPerCorrectAnswer !== settings.coinsPerCorrectAnswer ||
    clean.timeZoneId !== settings.timeZoneId ||
    clean.slots.join("|") !== settings.slots.join("|");
  const addSlot = () => {
    if (!newSlot || slots.includes(newSlot)) return;
    setSlots((s) => [...s, newSlot].sort((a, b) => a.localeCompare(b)));
  };
  const submit = () => {
    if (missing) return;
    save.mutate(clean, { onSuccess: () => (notify("تنظیمات ذخیره شد"), onClose()) });
  };

  return (
    <ServerSheet
      open
      title="تنظیمات سؤال روز"
      description="جایزهٔ هر جواب درست، نوبت‌هایی که هر روز سؤال باز می‌شه و منطقهٔ زمانی‌شان."
      onClose={onClose}
      error={save.isError ? adminErrorText(save.error) : undefined}
      footer={
        <SaveButton busy={save.isPending} disabled={!!missing || !changed} onClick={submit}>
          ذخیره
        </SaveButton>
      }
    >
      <NumberField label="سکهٔ هر جواب درست" suffix="سکه" value={coins} onChange={setCoins} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-[13px] font-medium text-muted-foreground">نوبت‌های روز</legend>
        {slots.length > 0 ? (
          <ul className="flex flex-wrap gap-2">
            {slots.map((slot, i) => (
              <li key={slot} className="flex h-9 items-center gap-1 rounded-full border border-line-strong bg-surface-2 ps-3 pe-1 font-display text-[14px] font-bold">
                <Clock className="size-3.5 text-live" aria-hidden="true" />
                {faDigits(slot)}
                <button
                  type="button"
                  aria-label={`برداشتن نوبت ${faDigits(slot)}`}
                  onClick={() => setSlots((s) => s.filter((_, j) => j !== i))}
                  className="flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">هنوز نوبتی نیست. با ساعت، یه نوبت اضافه کن.</p>
        )}
        <div className="flex gap-2">
          <Input
            type="time"
            value={newSlot}
            aria-label="ساعت نوبت تازه"
            onChange={(e) => setNewSlot(e.target.value)}
            className="w-[150px] font-display"
          />
          <Button type="button" variant="secondary" className="h-[50px]" disabled={!newSlot || slots.includes(newSlot)} onClick={addSlot}>
            <Plus aria-hidden="true" />
            افزودن نوبت
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">ساعت‌ها به منطقهٔ زمانی پایین حساب می‌شن.</p>
      </fieldset>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={zoneId} className="text-[13px] font-medium text-muted-foreground">
          منطقهٔ زمانی
        </Label>
        <Input id={zoneId} list={zoneList} dir="ltr" value={tz} placeholder="Asia/Tehran" onChange={(e) => setTz(e.target.value)} className="font-mono text-[13px]" />
        <datalist id={zoneList}>
          {ZONES.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
        <p className="text-xs text-muted-foreground">
          روزِ سؤال‌ها و نوبت‌ها با ساعت این منطقه عوض می‌شه؛ مثل <bdi lang="en" dir="ltr" className="font-mono text-foreground">Asia/Tehran</bdi>
        </p>
      </div>
      {missing && <p className="text-xs text-muted-foreground">{missing}</p>}
    </ServerSheet>
  );
}

/** Bulk upload: the server imports what it can and hands back the rejected rows with their reasons. */
function ImportSheet({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<AdminQuestionImport | null>(null);
  const upload = useImportQuestions();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(upload.error);
  const fileId = useId();
  const rejected = result?.rejected ?? [];

  const submit = () => {
    if (!file) return;
    upload.mutate(file, {
      onSuccess: (res) => {
        setResult(res);
        if (res.imported > 0) notify(`${formatNumber(res.imported)} سؤال اضافه شد`);
      },
    });
  };

  return (
    <ServerSheet
      open
      title="ورود گروهی سؤال‌ها"
      description="یه فایل سؤال‌ها بده تا یک‌جا اضافه بشن؛ ردیف‌های ایراددار با شماره و دلیل برمی‌گردن."
      onClose={onClose}
      error={upload.isError ? adminErrorText(upload.error) : null}
      footer={
        result ? (
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            باشه
          </Button>
        ) : (
          <SaveButton busy={upload.isPending} disabled={!file} onClick={submit}>
            آپلود و اضافه کردن
          </SaveButton>
        )
      }
    >
      {result ? (
        <div className="flex flex-col gap-3">
          <div className={cn("flex items-center gap-3 rounded-md border p-3.5", result.imported > 0 ? "border-primary-line bg-primary-soft" : "border-line-strong bg-surface-2")}>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-primary" aria-hidden="true">
              <Check className="size-4" strokeWidth={3} />
            </span>
            <p className="text-sm font-semibold">
              <span className="font-display text-[20px] font-bold">{formatNumber(result.imported)}</span> سؤال اضافه شد.
            </p>
          </div>
          {rejected.length > 0 && (
            <div className="flex flex-col gap-2 rounded-md border border-loss/30 bg-loss-soft p-3.5">
              <p className="flex items-center gap-2 text-sm font-semibold text-loss">
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                {formatNumber(rejected.length)} ردیف رد شد
              </p>
              <ul className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pe-1 text-[13px]">
                {rejected.map((r, i) => (
                  <li key={`${r.row}-${i}`} className="flex gap-2">
                    <span className="shrink-0 font-display font-bold">ردیف {formatNumber(r.row)}</span>
                    <span className="min-w-0 text-muted-foreground">{r.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            {rejected.length > 0 ? "ردیف‌های ردشده را توی فایل درست کن و دوباره بده." : "همه‌شون سالم بودن و سر جاشون نشستن."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted-foreground">فایل سؤال‌ها</span>
          <div className="flex items-center gap-3 rounded-md border border-dashed border-line-strong bg-dots p-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-surface-3 text-muted-foreground" aria-hidden="true">
              <FileSpreadsheet className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{file ? file.name : "هنوز فایلی انتخاب نشده"}</span>
              <span className="block text-xs text-muted-foreground">CSV یا Excel</span>
            </span>
            <Button asChild variant="secondary" size="sm">
              <label htmlFor={fileId} className="cursor-pointer">
                {upload.isPending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
                {file ? "عوضش کن" : "انتخاب فایل"}
              </label>
            </Button>
          </div>
          <input
            id={fileId}
            type="file"
            accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            disabled={upload.isPending}
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            سرور فایل را می‌خواند و سؤال‌های سالم را اضافه می‌کند. ردیف‌هایی که مشکل داشته باشند با شماره و دلیل برمی‌گردند تا درستشان کنی.
          </p>
        </div>
      )}
    </ServerSheet>
  );
}
