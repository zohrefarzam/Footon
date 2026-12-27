"use client";

import { useRef, useState } from "react";
import { ChevronRight, ListChecks, Plus, Search, X } from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminErrorText, type AdminMission, type MissionFields } from "@/lib/admin/api";
import { MISSIONS_PAGE_SIZE, useAdminMissions, useCreateMission, useSaveMission, useSignOutOn401 } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, NumberField, Pagination, SwitchField, TextField } from "./kit";
import { ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";
import { StatusFilter, type Status } from "./status-filter";

const ACTIVE: Record<Status, boolean | null> = { all: null, on: true, off: false };

const fieldsOf = (m: AdminMission, over: Partial<MissionFields> = {}): MissionFields => ({
  titleEn: m.titleEn,
  titleFa: m.titleFa,
  metric: m.metric,
  target: m.target,
  rewardCoins: m.rewardCoins,
  sortOrder: m.sortOrder,
  isActive: m.isActive,
  ...over,
});

/** First-week starter missions on the backend: search, on/off filter and paging on the server; the switch turns a mission on or off in place. */
export function MissionsAdmin() {
  const [status, setStatus] = useState<Status>("all");
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  const key = `${status}|${search}`;
  const [at, setAt] = useState({ key, page: 1 });
  const page = at.key === key ? at.page : 1;
  const list = useAdminMissions({ search, active: ACTIVE[status], page });
  const [editing, setEditing] = useState<AdminMission | "new" | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const paged = {
    page,
    pages: Math.max(1, Math.ceil(total / MISSIONS_PAGE_SIZE)),
    size: MISSIONS_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };

  return (
    <AdminPage
      title="مأموریت‌ها"
      note="مأموریت‌های هفتهٔ اول که بازیکن‌ها با کارهای واقعی انجامش می‌دن؛ جایزه را سرور می‌ده."
      action={
        <Button size="lg" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          مأموریت تازه
        </Button>
      }
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم مأموریت" aria-label="جستجوی مأموریت" className="ps-10 pe-11" />
          {q && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <StatusFilter value={status} onChange={setStatus} />
        {list.data && (
          <p className="text-xs text-muted-foreground lg:ms-auto" aria-live="polite">
            <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> مأموریت
          </p>
        )}
      </div>

      <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
        {list.isPending ? (
          <ListSkeleton rows={8} />
        ) : list.isError && !list.data ? (
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {search ? `مأموریتی با «${search}» پیدا نشد.` : status === "on" ? "هیچ مأموریت روشنی نیست." : status === "off" ? "هیچ مأموریت خاموشی نیست." : "هنوز مأموریتی ثبت نشده."}
          </p>
        ) : (
          <div aria-busy={list.isFetching} className={cn("transition-opacity", list.isPlaceholderData && "opacity-60")}>
            {rows.map((m) => (
              <Row key={m.id} mission={m} onEdit={() => setEditing(m)} />
            ))}
          </div>
        )}
        <Pagination paged={paged} />
      </Card>

      {editing && <MissionSheet key={editing === "new" ? "new" : editing.id} mission={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

function Row({ mission: m, onEdit }: { mission: AdminMission; onEdit: () => void }) {
  const save = useSaveMission();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(save.error);
  const toggle = (isActive: boolean) =>
    save.mutate({ id: m.id, fields: fieldsOf(m, { isActive }) }, { onSuccess: () => notify(isActive ? "مأموریت روشن شد" : "مأموریت خاموش شد") });
  const dim = !m.isActive && "opacity-55";

  return (
    <div className={cn("flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-hover [&+&]:border-t [&+&]:border-line", dim)}>
      <span aria-hidden="true" className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 lg:flex">
        <ListChecks className="size-4" />
      </span>
      <button type="button" onClick={onEdit} aria-label={`ویرایش ${m.titleFa}`} className="min-w-0 flex-1 rounded-sm text-start outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
        <span className="block truncate text-[15px] font-semibold">{m.titleFa}</span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
          <bdi lang="en" dir="ltr" className="font-mono">
            {m.metric}
          </bdi>{" "}
          • {formatNumber(m.target)} بار • ترتیب {formatNumber(m.sortOrder)}
        </span>
      </button>
      <span className="flex shrink-0 items-center gap-1 font-display text-[15px] font-bold text-live">
        {formatNumber(m.rewardCoins)}
        <Coin className="size-3.5 text-[7px]" />
      </span>
      <Switch checked={m.isActive} disabled={save.isPending} onCheckedChange={toggle} aria-label={`فعال بودن ${m.titleFa}`} />
      <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground rtl:rotate-180 lg:block" aria-hidden="true" />
    </div>
  );
}

function MissionSheet({ mission, onClose }: { mission: AdminMission | null; onClose: () => void }) {
  const isNew = mission === null;
  const [titleFa, setTitleFa] = useState(mission?.titleFa ?? "");
  const [titleEn, setTitleEn] = useState(mission?.titleEn ?? "");
  const [metric, setMetric] = useState(mission?.metric ?? "");
  const [target, setTarget] = useState(mission?.target ?? 1);
  const [coins, setCoins] = useState(mission?.rewardCoins ?? 1000);
  const [order, setOrder] = useState(mission?.sortOrder ?? 0);
  const [active, setActive] = useState(mission?.isActive ?? true);

  const update = useSaveMission();
  const create = useCreateMission();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(update.error);
  useSignOutOn401(create.error);
  const op = isNew ? create : update;

  const fields: MissionFields = {
    titleFa: titleFa.trim(),
    titleEn: titleEn.trim(),
    metric: metric.trim(),
    target: Math.max(1, target),
    rewardCoins: Math.max(0, coins),
    sortOrder: order,
    isActive: active,
  };
  const missing = !fields.titleFa
    ? "اسم فارسی لازمه."
    : !fields.titleEn
      ? "اسم انگلیسی لازمه."
      : !fields.metric
        ? "متریک لازمه."
        : null;

  const save = () => {
    const done = { onSuccess: () => (notify(isNew ? "مأموریت ساخته شد" : "مأموریت ذخیره شد"), onClose()) };
    if (isNew) create.mutate(fields, done);
    else update.mutate({ id: mission.id, fields }, done);
  };

  return (
    <ServerSheet
      open
      title={isNew ? "مأموریت تازه" : `ویرایش ${mission.titleFa}`}
      description={isNew ? undefined : mission.id}
      onClose={onClose}
      error={op.isError ? adminErrorText(op.error) : null}
      footer={
        <SaveButton busy={op.isPending} disabled={!!missing} onClick={save}>
          {isNew ? "بساز" : "ذخیره"}
        </SaveButton>
      }
    >
      <TextField label="اسم فارسی" value={titleFa} onChange={setTitleFa} />
      <TextField label="اسم انگلیسی" value={titleEn} onChange={setTitleEn} dir="ltr" />
      <TextField label="متریک (کاری که سرور می‌شمره)" value={metric} onChange={setMetric} dir="ltr" />
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="هدف" suffix="بار" value={target} onChange={(v) => setTarget(Math.max(1, v))} />
        <NumberField label="جایزه" suffix="سکه" value={coins} onChange={setCoins} />
      </div>
      <NumberField label="ترتیب" value={order} onChange={setOrder} />
      <SwitchField label="فعال باشه" checked={active} onChange={setActive} />
    </ServerSheet>
  );
}
