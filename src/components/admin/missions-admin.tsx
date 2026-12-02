"use client";

import { useState } from "react";
import { CalendarDays, Pencil, Plus, Sun, Trophy, Users, type LucideIcon } from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { upsert, useAdmin, type AdminQuest } from "@/lib/admin/store";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Chips, EditSheet, NumberField, Pagination, SwitchField, TextField, usePaged } from "./kit";

type Kind = AdminQuest["kind"];
const KINDS: { value: Kind; label: string; icon: LucideIcon }[] = [
  { value: "daily", label: "روزانه", icon: Sun },
  { value: "weekly", label: "هفتگی", icon: CalendarDays },
  { value: "seasonal", label: "فصلی", icon: Trophy },
  { value: "group", label: "گروهی", icon: Users },
];
const KIND = Object.fromEntries(KINDS.map((k) => [k.value, k])) as Record<Kind, (typeof KINDS)[number]>;

/** Mission · goal · level · reward · on · edit on desktop; phones fold goal + level into the caption. */
const COLS = "grid grid-cols-[36px_minmax(0,1fr)_auto_auto] items-center gap-3 lg:grid-cols-[36px_minmax(0,1fr)_80px_80px_150px_56px_96px]";

function Reward({ q }: { q: AdminQuest }) {
  return (
    <span className="flex flex-col items-end gap-0.5 lg:flex-row lg:items-center lg:gap-2">
      <span className="font-display text-[14px] font-bold">
        {formatNumber(q.xp)} <span lang="en" className="text-[11px] text-muted-foreground">XP</span>
      </span>
      {q.coins > 0 && (
        <span className="flex items-center gap-1 font-display text-[14px] font-bold text-live">
          {formatNumber(q.coins)}
          <Coin className="size-3.5 text-[7px]" />
        </span>
      )}
    </span>
  );
}

/** How the mission sits on the player's Quests screen: icon, title, an empty track, the reward. */
function Preview({ q }: { q: AdminQuest }) {
  const Icon = KIND[q.kind].icon;
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
        <Icon className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="truncate text-[14px] font-semibold">{q.title || "متن مأموریت"}</span>
        <span className="flex items-center gap-2">
          <span className="h-1.5 flex-1 rounded-full bg-track" />
          <span className="font-display text-xs text-muted-foreground">
            {formatNumber(0)}/{formatNumber(q.target)}
          </span>
        </span>
      </span>
      <Reward q={q} />
    </div>
  );
}

export function MissionsAdmin() {
  const quests = useAdmin((s) => s.quests);
  const set = useAdmin((s) => s.set);
  const [tab, setTab] = useState<Kind>("daily");
  const [draft, setDraft] = useState<AdminQuest | null>(null);
  const put = <K extends keyof AdminQuest>(k: K, v: AdminQuest[K]) => setDraft((d) => d && { ...d, [k]: v });
  const rows = quests.filter((q) => q.kind === tab).toSorted((a, b) => a.level - b.level);
  const paged = usePaged(rows, 10, tab);

  return (
    <AdminPage
      title="مأموریت‌ها"
      note="مأموریت‌ها با بازی کردن جلو میرن؛ جایزه‌شون را سرور میده."
      action={
        <Button size="lg" onClick={() => setDraft({ id: `q-${Date.now()}`, kind: tab, title: "", target: 1, xp: 30, coins: 30, level: 1, enabled: true })}>
          <Plus aria-hidden="true" />
          مأموریت تازه
        </Button>
      }
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as Kind)} className="flex flex-col gap-3">
        <TabsList aria-label="نوع مأموریت" className="lg:mx-0 lg:px-0">
          {KINDS.map((k) => {
            const all = quests.filter((q) => q.kind === k.value);
            return (
              <TabsTrigger key={k.value} value={k.value} className="group gap-1.5">
                <k.icon className="size-4" aria-hidden="true" />
                {k.label}
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-surface-3 px-1.5 font-display text-xs text-muted-foreground group-data-[state=active]:bg-primary-soft group-data-[state=active]:text-primary">
                  {formatNumber(all.filter((q) => q.enabled).length)}/{formatNumber(all.length)}
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={tab}>
          <Card className="overflow-hidden">
            <div aria-hidden="true" className={cn(COLS, "hidden border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid")}>
              <span className="col-span-2">مأموریت</span>
              <span>هدف</span>
              <span>از سطح</span>
              <span>جایزه</span>
              <span className="text-center">فعال</span>
              <span />
            </div>
            {rows.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">هنوز مأموریت {KIND[tab].label} نیست.</p>}
            {paged.items.map((q) => {
              const Icon = KIND[q.kind].icon;
              return (
                <div key={q.id} className={cn(COLS, "px-4 py-3 transition-colors hover:bg-surface-hover [&+&]:border-t [&+&]:border-line")}>
                  <span aria-hidden="true" className={cn("flex size-9 items-center justify-center rounded-full bg-surface-3", !q.enabled && "opacity-50")}>
                    <Icon className="size-4" />
                  </span>
                  <span className={cn("min-w-0", !q.enabled && "opacity-60")}>
                    <label htmlFor={`q-on-${q.id}`} className="block truncate text-[15px] font-semibold">
                      {q.title}
                    </label>
                    <span className="block truncate text-xs text-muted-foreground">
                      {!q.enabled ? "خاموش • بازیکن‌ها نمی‌بیننش" : <span className="lg:hidden">{formatNumber(q.target)} بار • از سطح {formatNumber(q.level)} • {formatNumber(q.xp)} XP{q.coins > 0 && <span className="text-live"> • {formatNumber(q.coins)} سکه</span>}</span>}
                    </span>
                  </span>
                  <span className="hidden font-display text-[15px] font-bold lg:block">
                    {formatNumber(q.target)} <span className="font-sans text-xs font-normal text-muted-foreground">بار</span>
                  </span>
                  <span className="hidden font-display text-[15px] font-bold lg:block">{formatNumber(q.level)}</span>
                  <span className={cn("hidden lg:block", !q.enabled && "opacity-60")}>
                    <Reward q={q} />
                  </span>
                  <Switch id={`q-on-${q.id}`} checked={q.enabled} onCheckedChange={(enabled) => set("quests", upsert(quests, { ...q, enabled }))} className="lg:justify-self-center" />
                  <Button type="button" variant="secondary" size="sm" aria-label={`ویرایش ${q.title}`} onClick={() => setDraft(q)} className="size-9 justify-self-end rounded-full px-0 lg:w-auto lg:px-3.5">
                    <Pencil aria-hidden="true" />
                    <span className="hidden lg:inline">ویرایش</span>
                  </Button>
                </div>
              );
            })}
            <Pagination paged={paged} />
          </Card>
        </TabsContent>
      </Tabs>

      <EditSheet
        open={!!draft}
        isNew={!!draft && !quests.some((q) => q.id === draft.id)}
        noun="مأموریت"
        missing={!draft?.title.trim() ? "متن مأموریت لازمه." : draft.target < 1 ? "هدف باید دست‌کم ۱ باشه." : undefined}
        onClose={() => setDraft(null)}
        onSave={() => (set("quests", upsert(quests, draft!)), setDraft(null))}
        onDelete={() => (set("quests", quests.filter((q) => q.id !== draft!.id)), setDraft(null))}
      >
        {draft && (
          <>
            <Preview q={draft} />
            <TextField label="متن مأموریت" value={draft.title} onChange={(v) => put("title", v)} />
            <Chips label="نوع" value={draft.kind} options={KINDS} onChange={(v) => put("kind", v)} />
            <div className="grid grid-cols-2 gap-2">
              <NumberField label="هدف" suffix="بار" value={draft.target} onChange={(v) => put("target", v)} />
              <NumberField label="از سطح" value={draft.level} onChange={(v) => put("level", Math.max(1, v))} />
              <NumberField label="جایزهٔ XP" suffix="XP" value={draft.xp} onChange={(v) => put("xp", v)} />
              <NumberField label="جایزهٔ سکه" suffix="سکه" value={draft.coins} onChange={(v) => put("coins", v)} />
            </div>
            <SwitchField label="فعال باشه" checked={draft.enabled} onChange={(v) => put("enabled", v)} />
          </>
        )}
      </EditSheet>
    </AdminPage>
  );
}
