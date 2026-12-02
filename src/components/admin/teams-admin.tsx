"use client";

import { useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";

import { TeamCrest } from "@/components/footon/team-crest";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Pagination, usePaged } from "./kit";

type Tab = "all" | "popular";
/** Crest · name · code · status · action on desktop; phones keep crest · name (code under it) · action. */
const COLS = "grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[32px_minmax(0,1fr)_120px_140px_104px]";

/** Every team, or just the popular ones, as one dense searchable list; each row adds or removes itself. */
export function TeamsAdmin() {
  const teams = useAdmin((s) => s.teams);
  const set = useAdmin((s) => s.set);
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase();
  const popularCount = teams.filter((t) => t.popular).length;
  const matches = teams
    .filter((t) => (tab === "all" || t.popular) && (!s || t.name.includes(q.trim()) || t.code.toLowerCase().includes(s)))
    .toSorted((a, b) => a.name.localeCompare(b.name, "fa"));
  const paged = usePaged(matches, 10, `${tab}|${q}`);
  const toggle = (code: string) => set("teams", teams.map((x) => (x.code === code ? { ...x, popular: !x.popular } : x)));
  const tabs: { value: Tab; label: string; count: number }[] = [
    { value: "all", label: "همهٔ تیم‌ها", count: teams.length },
    { value: "popular", label: "محبوب", count: popularCount },
  ];

  return (
    <AdminPage title="تیم‌ها" note="تیم‌هایی که بیشتر بازیکن‌ها دنبالشون می‌کنن را محبوب کن.">
      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="flex flex-col gap-3">
        <TabsList aria-label="تیم‌ها" className="lg:mx-0 lg:px-0">
          {tabs.map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="group gap-1.5">
              {t.label}
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-3 px-1.5 font-display text-xs text-muted-foreground group-data-[state=active]:bg-primary-soft group-data-[state=active]:text-primary">
                {formatNumber(t.count)}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="relative lg:max-w-md">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم یا کد تیم" aria-label="جستجوی تیم" className="ps-10 pe-11" />
          {q && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {formatNumber(matches.length)} تیم
        </p>

        <TabsContent value={tab}>
          <Card className="overflow-hidden">
            <div aria-hidden="true" className={cn(COLS, "border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground")}>
              <span className="col-span-2">
                تیم • {formatNumber(matches.length)}
              </span>
              <span className="hidden lg:block">کد</span>
              <span className="hidden lg:block">وضعیت</span>
              <span className="text-center">محبوب</span>
            </div>
            {matches.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                {q ? `تیمی با «${q}» پیدا نشد.` : "هنوز تیمی محبوب نیست. از «همهٔ تیم‌ها» با + اضافه کن."}
              </p>
            )}
            <ul>
              {paged.items.map((t) => (
                <li key={t.code} className={cn(COLS, "min-h-14 px-4 py-2 transition-colors hover:bg-surface-hover [&+&]:border-t [&+&]:border-line", t.popular && tab === "all" && "bg-primary-soft/40")}>
                  <TeamCrest code={t.code} colors={t.colors} logo={t.logo} size="sm" />
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{t.name}</span>
                    <span className="block font-mono text-[11px] text-muted-foreground lg:hidden">
                      <bdi lang="en" dir="ltr">{t.code}</bdi>
                    </span>
                  </span>
                  <span className="hidden font-mono text-[13px] text-muted-foreground lg:block">
                    <bdi lang="en" dir="ltr">{t.code}</bdi>
                  </span>
                  <span className="hidden lg:block">
                    {t.popular ? (
                      <span className="inline-flex h-6 items-center gap-1 rounded-full bg-primary-soft px-2.5 text-xs font-semibold text-primary">
                        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                        محبوب
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">عادی</span>
                    )}
                  </span>
                  {/* one fixed-width button per row so every action lines up */}
                  <Button
                    type="button"
                    size="sm"
                    variant={t.popular ? "ghost" : "secondary"}
                    aria-pressed={!!t.popular}
                    aria-label={`${t.name} محبوبه`}
                    onClick={() => toggle(t.code)}
                    className="w-[104px] rounded-full text-muted-foreground"
                  >
                    {t.popular ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
                    {t.popular ? "برداشتن" : "افزودن"}
                  </Button>
                </li>
              ))}
            </ul>
            <Pagination paged={paged} />
          </Card>
        </TabsContent>
      </Tabs>
    </AdminPage>
  );
}
