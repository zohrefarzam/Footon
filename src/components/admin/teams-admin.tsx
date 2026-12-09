"use client";

import { useId, useRef, useState } from "react";
import { Check, ChevronRight, Loader2, Pin, Search, TrendingUp, X } from "lucide-react";

import { TeamCrest } from "@/components/footon/team-crest";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { adminErrorText, type AdminTeam } from "@/lib/admin/api";
import { TEAMS_PAGE_SIZE, useAdminTeams, useKnownPopularity, useSetPersianName, useSetPopularity, useSignOutOn401 } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, TextField } from "./kit";
import { FilterMenu, type FilterOption } from "./status-filter";
import { CursorPagination, ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";

/** A 0–1 score keeps its decimals (۰٫۷۵); `formatNumber` would round it to a whole number. */
const scoreFmt = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 3 });
const formatScore3 = (n: number) => scoreFmt.format(n);

type Tab = "all" | "missing";
const NAME_OPTIONS: FilterOption<Tab>[] = [
  { value: "all", label: "همه", mark: "all" },
  { value: "missing", label: "بدون اسم فارسی", mark: "off" },
];
/** Desktop: crest · Persian name · feed name + country · state · verb. Phones: crest · both names stacked · verb. */
const COLS = "grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[30px_minmax(0,1.1fr)_minmax(0,1fr)_128px_72px] lg:gap-4";

/** A team's crest box: the backend logo, else its code (or the first letters of its name). */
const crestCode = (t: AdminTeam) => (t.code ?? t.name.slice(0, 3)).toUpperCase();

/** The feed's own name and country, left to right inside a right-to-left line. */
function FeedName({ team }: { team: AdminTeam }) {
  return (
    <>
      <bdi lang="en" dir="ltr">
        {team.name}
      </bdi>
      {team.country && (
        <>
          {" • "}
          <bdi lang="en" dir="ltr">
            {team.country}
          </bdi>
        </>
      )}
    </>
  );
}

/** No Persian name yet: a dashed chip, the app's "missing / not yet" look. */
function NoName() {
  return <span className="inline-flex h-6 items-center rounded-full border border-dashed border-line-strong px-2.5 text-xs text-muted-foreground">بدون اسم فارسی</span>;
}

/** Where the name comes from, in a word and a shape: pinned by an admin, from the feed, or none. */
function NameState({ team }: { team: AdminTeam }) {
  if (!team.persianName) return <span className="text-xs text-muted-foreground">نداره</span>;
  if (!team.persianNamePinned) return <span className="text-xs text-muted-foreground">از فید</span>;
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full border border-line-strong bg-surface-2 px-2.5 text-xs font-semibold">
      <Pin className="size-3" aria-hidden="true" />
      ثابت
    </span>
  );
}

/** Every team from the football feed, searchable on the server; each one's Persian name is edited here. */
export function TeamsAdmin() {
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  const teams = useAdminTeams({ search, missingOnly: tab === "missing" });
  const [editing, setEditing] = useState<AdminTeam | null>(null);
  // one server page at a time; going back to page 1 whenever the tab or the search changes
  const key = `${tab}|${search}`;
  const [at, setAt] = useState({ key, index: 0 });
  const index = at.key === key ? at.index : 0;
  const loaded = teams.data?.pages.length ?? 0;
  const rows = teams.data?.pages[index]?.teams ?? [];
  const listTop = useRef<HTMLDivElement>(null);
  const go = async (next: number) => {
    if (next >= loaded) {
      // stay on this page if the next one didn't come (the error shows; the button stays to retry)
      const res = await teams.fetchNextPage();
      if ((res.data?.pages.length ?? 0) <= next) return;
    }
    setAt({ key, index: next });
    listTop.current?.scrollIntoView({ block: "nearest" });
  };

  return (
    <AdminPage title="تیم‌ها" note="اسم فارسی هر تیم همونیه که بازیکن‌ها توی اپ می‌بینن. اسمی که اینجا بنویسی ثابت می‌مونه و فید عوضش نمی‌کنه.">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-full lg:max-w-md">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم تیم" aria-label="جستجوی تیم" className="ps-10 pe-11" />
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
        <FilterMenu label="اسم فارسی" value={tab} options={NAME_OPTIONS} onChange={setTab} />
      </div>

      <>
        <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
          <div aria-hidden="true" className={cn(COLS, "border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground")}>
            <span className="col-span-2">اسم فارسی</span>
            <span className="hidden lg:block">اسم توی فید</span>
            <span className="hidden lg:block">وضعیت</span>
            <span />
          </div>
          {teams.isPending ? (
            <ListSkeleton rows={10} />
          ) : teams.isError && !rows.length ? (
            <LoadError error={teams.error} onRetry={() => teams.refetch()} />
          ) : rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              {search ? `تیمی با «${search}» پیدا نشد.` : tab === "missing" ? "همهٔ تیم‌ها اسم فارسی دارن." : "هنوز تیمی نیومده."}
            </p>
          ) : (
            <ul aria-busy={teams.isFetching}>
              {rows.map((t) => (
                <li key={t.id} className="[&+&]:border-t [&+&]:border-line">
                  {/* the whole row opens the editor, like every other admin list */}
                  <button
                    type="button"
                    onClick={() => setEditing(t)}
                    className={cn(
                      COLS,
                      "group min-h-16 w-full px-4 py-2.5 text-start outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60",
                    )}
                  >
                    <TeamCrest code={crestCode(t)} logo={t.logo ?? undefined} size="sm" />
                    <span className="min-w-0">
                      {t.persianName ? <span className="block truncate text-[15px] font-semibold">{t.persianName}</span> : <NoName />}
                      {/* phones: the feed name under it, inline so it keeps the row's right edge */}
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground lg:hidden">
                        <FeedName team={t} />
                      </span>
                    </span>
                    <span className="hidden min-w-0 lg:block">
                      <span className="block truncate text-[14px]">
                        <bdi lang="en" dir="ltr">
                          {t.name}
                        </bdi>
                      </span>
                      {t.country && (
                        <span className="block truncate text-xs text-muted-foreground">
                          <bdi lang="en" dir="ltr">
                            {t.country}
                          </bdi>
                        </span>
                      )}
                    </span>
                    <span className="hidden lg:block">
                      <NameState team={t} />
                    </span>
                    <span className="flex items-center gap-0.5 text-xs font-semibold text-muted-foreground transition-colors group-hover:text-foreground">
                      {t.persianName ? "ویرایش" : "نوشتن"}
                      <ChevronRight className="size-3.5 transition-transform rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <CursorPagination
            index={index}
            size={TEAMS_PAGE_SIZE}
            count={rows.length}
            hasNext={index < loaded - 1 || !!teams.hasNextPage}
            busy={teams.isFetchingNextPage}
            onPage={go}
          />
        </Card>
        {rows.length > 0 && (
          <p className="sr-only" aria-live="polite">
            {formatNumber(rows.length)} تیم
          </p>
        )}
      </>
      {editing && <NameSheet key={editing.id} team={editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

/** One team's Persian name. Empty clears it: the feed's name comes back and the pin goes. */
function NameSheet({ team, onClose }: { team: AdminTeam; onClose: () => void }) {
  const [name, setName] = useState(team.persianName ?? "");
  const save = useSetPersianName();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(save.error);
  const pop = useSetPopularity();
  useSignOutOn401(pop.error);
  const known = useKnownPopularity(team.id);
  const popId = useId();
  const [score, setScore] = useState("");
  // Persian keyboards: ۸۰٫۵ → 80.5
  const parsed = Number(toLatinDigits(score).trim().replace(/[٫,]/g, "."));
  const invalid = score.trim() !== "" && !(Number.isFinite(parsed) && parsed >= 0 && parsed <= 1);
  const submitScore = (popularityScore: number) => pop.mutate({ teamId: team.id, popularityScore }, { onSuccess: () => notify("امتیاز ذخیره شد") });
  const value = name.trim() || null;

  const submit = (persianName: string | null) =>
    save.mutate(
      { teamId: team.id, persianName },
      {
        onSuccess: () => {
          notify(persianName ? "اسم ذخیره شد" : "اسم پاک شد");
          onClose();
        },
      },
    );

  return (
    <ServerSheet
      open
      title={`ویرایش ${team.name}`}
      description={team.persianNamePinned ? "این اسم را یه ادمین نوشته و ثابته." : team.persianName ? "این اسم از فید اومده؛ اگه عوضش کنی ثابت میشه." : "هنوز اسم فارسی نداره."}
      onClose={onClose}
      error={save.isError ? adminErrorText(save.error) : pop.isError ? adminErrorText(pop.error) : null}
      footer={
        <>
          {team.persianName && (
            <Button variant="secondary" className="flex-1" disabled={save.isPending} onClick={() => submit(null)}>
              پاک کردن
            </Button>
          )}
          <SaveButton busy={save.isPending} disabled={!value || value === team.persianName} onClick={() => submit(value)}>
            ذخیره
          </SaveButton>
        </>
      }
    >
      <TextField label="اسم فارسی" value={name} onChange={setName} />

      {/* popularity: its own save, since it is its own call; the list never carries the score */}
      <section aria-labelledby={popId} className="flex flex-col gap-2.5 border-t border-line pt-3.5">
        <div className="flex items-center justify-between gap-3">
          <h3 id={popId} className="flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground">
            <TrendingUp className="size-4" aria-hidden="true" />
            امتیاز محبوبیت
          </h3>
          {known !== null && (
            <span className="text-xs text-muted-foreground">
              آخرین مقدار: <bdi className="font-display text-foreground">{formatScore3(known)}</bdi>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Input
            value={score}
            onChange={(e) => setScore(e.target.value)}
            inputMode="decimal"
            dir="ltr"
            aria-labelledby={popId}
            aria-invalid={invalid}
            placeholder={known !== null ? String(known) : "مثلاً 0.75"}
            className="min-w-0 flex-1 text-start"
          />
          <Button variant="secondary" className="h-[50px]" disabled={pop.isPending || invalid || score.trim() === ""} onClick={() => submitScore(parsed)}>
            {pop.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {pop.isPending ? "صبر کن…" : "ذخیرهٔ امتیاز"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{invalid ? "یه عدد بین ۰ و ۱ بنویس، مثلاً ۰٫۷۵." : "عددی بین ۰ و ۱؛ هرچی به ۱ نزدیک‌تر باشه تیم محبوب‌تره."}</p>
        {pop.data && (
          <p role="status" className="flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Check className="size-3.5" aria-hidden="true" />
            از <bdi>{formatScore3(pop.data.oldScore)}</bdi> شد <bdi>{formatScore3(pop.data.newScore)}</bdi>
          </p>
        )}
      </section>
    </ServerSheet>
  );
}
