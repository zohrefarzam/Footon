"use client";

import { useRef, useState } from "react";
import { ChevronRight, Search, Trophy, X } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { adminErrorText, type AdminCompetition } from "@/lib/admin/api";
import { COMPETITIONS_PAGE_SIZE, useAdminCompetitions, useConfigureCompetition, useSetCompetitionName, useSignOutOn401 } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Pagination, SwitchField, TextField } from "./kit";
import { StatusFilter, type Status } from "./status-filter";
import { ListSkeleton, LoadError, SaveButton, ServerSheet, useDebounced } from "./remote";

const ENABLED: Record<Status, boolean | null> = { all: null, on: true, off: false };
const INT32 = 2_147_483_647;

/** A competition's logo in a round tile (competitions are roundels, clubs are shields); a trophy when there is none. */
function CompLogo({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line-strong bg-surface-2 p-1.5">
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className="size-full object-contain" />
      ) : (
        <Trophy className="size-4 text-muted-foreground" aria-hidden="true" />
      )}
    </span>
  );
}

/** Every competition from the football feed: search, filter and page on the server; name, on/off and priority are edited here. */
export function CompetitionsAdmin() {
  const [status, setStatus] = useState<Status>("all");
  const [q, setQ] = useState("");
  const search = useDebounced(q.trim());
  // back to page 1 whenever the filter or the search changes
  const key = `${status}|${search}`;
  const [at, setAt] = useState({ key, page: 1 });
  const page = at.key === key ? at.page : 1;
  const list = useAdminCompetitions({ search, enabled: ENABLED[status], page });
  const [editing, setEditing] = useState<AdminCompetition | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / COMPETITIONS_PAGE_SIZE));
  const paged = {
    page,
    pages,
    size: COMPETITIONS_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };

  return (
    <AdminPage title="لیگ‌ها" note="اسم فارسی، روشن یا خاموش بودن و اولویت هر لیگ را اینجا تنظیم کن. لیگ خاموش بین بازی‌های اپ نمیاد.">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative lg:w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم لیگ یا کشور" aria-label="جستجوی لیگ" className="ps-10 pe-11" />
          {q && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <StatusFilter value={status} onChange={setStatus} />
        {list.data && (
          <p className="text-xs text-muted-foreground lg:ms-auto" aria-live="polite">
            <span className="font-display text-[13px] font-bold text-foreground">{formatNumber(total)}</span> لیگ
          </p>
        )}
      </div>

      <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
        {list.isPending ? (
          <ListSkeleton rows={10} />
        ) : list.isError && !list.data ? (
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            {search ? `لیگی با «${search}» پیدا نشد.` : status === "on" ? "هیچ لیگی روشن نیست." : status === "off" ? "هیچ لیگی خاموش نیست." : "هنوز لیگی نیومده."}
          </p>
        ) : (
          <table aria-busy={list.isFetching} className={cn("w-full border-collapse transition-opacity", list.isPlaceholderData && "opacity-60")}>
            <caption className="sr-only">لیگ‌ها</caption>
            <thead className="bg-surface-2 text-xs font-medium text-muted-foreground max-lg:sr-only">
              <tr className="border-b border-line">
                <th scope="col" className="w-20 px-4 py-2.5 text-start font-medium">لوگو</th>
                <th scope="col" className="px-4 py-2.5 text-start font-medium">اسم فارسی</th>
                <th scope="col" className="hidden px-4 py-2.5 text-start font-medium lg:table-cell">اسم اصلی</th>
                <th scope="col" className="hidden w-[16%] px-4 py-2.5 text-start font-medium lg:table-cell">کشور</th>
                <th scope="col" className="hidden w-24 px-4 py-2.5 text-start font-medium lg:table-cell">نوع</th>
                <th scope="col" className="hidden w-24 px-4 py-2.5 text-start font-medium lg:table-cell">اولویت</th>
                <th scope="col" className="w-28 px-4 py-2.5 text-start font-medium lg:w-36">وضعیت</th>
                <th scope="col" className="w-12 px-4 py-2.5"><span className="sr-only">ویرایش</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <Row key={c.id} comp={c} onEdit={() => setEditing(c)} />
              ))}
            </tbody>
          </table>
        )}
        <Pagination paged={paged} />
      </Card>
      {editing && <EditSheet key={editing.id} comp={editing} onClose={() => setEditing(null)} />}
    </AdminPage>
  );
}

/** A table row. Clicking it opens the editor (the name button is the keyboard way in); the switch flips on/off in place. */
function Row({ comp: c, onEdit }: { comp: AdminCompetition; onEdit: () => void }) {
  const configure = useConfigureCompetition();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(configure.error);
  const toggle = (isEnabled: boolean) =>
    configure.mutate(
      { id: c.id, isEnabled, priority: c.priority },
      { onSuccess: () => notify(isEnabled ? "لیگ روشن شد" : "لیگ خاموش شد"), onError: (e) => notify(adminErrorText(e)) },
    );
  const label = c.persianName ?? c.name;
  const dim = !c.isEnabled && "opacity-55";
  return (
    <tr onClick={onEdit} className="cursor-pointer border-t border-line transition-colors first:border-t-0 hover:bg-surface-hover">
      <td className="px-4 py-3">
        <span className={cn("block transition-opacity", dim)}>
          <CompLogo src={c.logo} />
        </span>
      </td>
      <td className={cn("min-w-0 px-4 py-3 transition-opacity", dim)}>
        <button
          type="button"
          onClick={(e) => (e.stopPropagation(), onEdit())}
          aria-label={`ویرایش ${label}`}
          className="block max-w-full truncate rounded-sm text-start text-[15px] font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {c.persianName ?? <span className="font-medium text-muted-foreground">بدون اسم فارسی</span>}
        </button>
        {/* phones fold the other columns under the name */}
        <span className="mt-0.5 block truncate text-[13px] lg:hidden">
          <bdi lang="en" dir="ltr">{c.name}</bdi>
        </span>
        <span className="mt-0.5 block truncate text-xs text-muted-foreground lg:hidden">
          {c.country && (
            <>
              <bdi lang="en" dir="ltr">{c.country}</bdi>
              {" • "}
            </>
          )}
          اولویت <span className="font-display font-bold text-foreground">{formatNumber(c.priority)}</span>
        </span>
      </td>
      <td className={cn("hidden px-4 py-3 text-[14px] transition-opacity lg:table-cell", dim)}>
        <bdi lang="en" dir="ltr">{c.name}</bdi>
      </td>
      <td className={cn("hidden px-4 py-3 transition-opacity lg:table-cell", dim)}>
        <span className="flex items-center gap-2">
          {c.countryFlag && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.countryFlag} alt="" loading="lazy" className="size-4 shrink-0 rounded-full object-cover" />
          )}
          <span className="truncate text-[14px]">
            <bdi lang="en" dir="ltr">{c.country ?? "—"}</bdi>
          </span>
        </span>
      </td>
      <td className={cn("hidden px-4 py-3 text-xs text-muted-foreground transition-opacity lg:table-cell", dim)}>
        <bdi lang="en" dir="ltr">{c.type}</bdi>
      </td>
      <td className="hidden px-4 py-3 font-display text-[15px] font-bold lg:table-cell">{formatNumber(c.priority)}</td>
      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <span className="flex items-center justify-end gap-2.5 lg:justify-start">
          <Switch checked={c.isEnabled} disabled={configure.isPending} onCheckedChange={toggle} aria-label={`روشن بودن ${label}`} />
          <span aria-hidden="true" className={cn("hidden w-10 text-xs font-semibold lg:block", c.isEnabled ? "text-primary" : "text-muted-foreground")}>
            {c.isEnabled ? "روشن" : "خاموش"}
          </span>
        </span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        <ChevronRight className="size-4 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
      </td>
    </tr>
  );
}

/** One competition: Persian name, on/off and priority, saved together with one button (each part is its own call). */
function EditSheet({ comp, onClose }: { comp: AdminCompetition; onClose: () => void }) {
  const [name, setName] = useState(comp.persianName ?? "");
  const [enabled, setEnabled] = useState(comp.isEnabled);
  const [priority, setPriority] = useState(String(comp.priority));
  const setNameCall = useSetCompetitionName();
  const configure = useConfigureCompetition();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(setNameCall.error);
  useSignOutOn401(configure.error);

  const value = name.trim() || null;
  const nameChanged = value !== comp.persianName;
  const latin = toLatinDigits(priority).trim();
  const parsed = Number(latin);
  const priorityOk = /^-?\d+$/.test(latin) && Math.abs(parsed) <= INT32;
  const configChanged = enabled !== comp.isEnabled || (priorityOk && parsed !== comp.priority);
  const busy = setNameCall.isPending || configure.isPending;
  const error = setNameCall.isError ? setNameCall.error : configure.isError ? configure.error : null;

  const save = async () => {
    try {
      if (nameChanged) await setNameCall.mutateAsync({ id: comp.id, persianName: value });
      if (configChanged) await configure.mutateAsync({ id: comp.id, isEnabled: enabled, priority: parsed });
    } catch {
      return; // the refusal shows under the buttons; the sheet stays open to retry
    }
    notify("لیگ ذخیره شد");
    onClose();
  };

  return (
    <ServerSheet
      open
      title={`ویرایش ${comp.name}`}
      description={comp.country ? `${comp.type} • ${comp.country}` : comp.type}
      onClose={onClose}
      error={error ? adminErrorText(error) : null}
      footer={
        <SaveButton busy={busy} disabled={!(nameChanged || configChanged) || !priorityOk} onClick={save}>
          ذخیره
        </SaveButton>
      }
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted-foreground">اسم اصلی</span>
        <p className="rounded-md border border-line bg-surface-2 px-3.5 py-3 text-[15px] font-medium">
          <bdi lang="en" dir="ltr">{comp.name}</bdi>
        </p>
      </div>
      <TextField label="اسم فارسی" value={name} onChange={setName} />
      <SwitchField label="روشن" checked={enabled} onChange={setEnabled} />
      <div className="flex flex-col gap-1.5 border-t border-line pt-3.5">
        <label htmlFor={`prio-${comp.id}`} className="text-[13px] font-medium text-muted-foreground">
          اولویت
        </label>
        <Input
          id={`prio-${comp.id}`}
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          inputMode="numeric"
          dir="ltr"
          aria-invalid={!priorityOk}
          className="text-start"
        />
        <p className="text-xs text-muted-foreground">{priorityOk ? "یه عدد صحیح؛ ترتیب لیگ‌ها با همین تعیین میشه." : "یه عدد صحیح بنویس، مثلاً ۱۰."}</p>
      </div>
    </ServerSheet>
  );
}
