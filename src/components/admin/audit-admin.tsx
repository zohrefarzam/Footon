"use client";

import { useId, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuditAction, AuditOutcome } from "@/lib/admin/api";
import { useAdmins, useAudit } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Chips } from "./kit";
import { ListSkeleton, LoadError, LoadMore, useDebounced } from "./remote";

const OUTCOMES: { value: AuditOutcome | ""; label: string }[] = [
  { value: "", label: "همه" },
  { value: "Succeeded", label: "موفق" },
  { value: "Rejected", label: "رد شد" },
  { value: "Failed", label: "خطا" },
];

const when = new Intl.DateTimeFormat("fa-IR", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** Every admin action the backend recorded, newest first, with who did it and how it ended. */
export function AuditAdmin() {
  const [outcome, setOutcome] = useState<AuditOutcome | "">("");
  const [adminId, setAdminId] = useState("");
  const [cmd, setCmd] = useState("");
  const command = useDebounced(cmd.trim());
  const audit = useAudit({ adminId, command, outcome });
  const admins = useAdmins();
  const rows = audit.data?.pages.flatMap((p) => p.actions) ?? [];
  const adminSelect = useId();

  return (
    <AdminPage title="گزارش کارها" note="هر کاری که ادمین‌ها روی سرور کردن، با نتیجه‌اش. فقط خوندنیه.">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:gap-4">
        <Chips label="نتیجه" value={outcome} options={OUTCOMES} onChange={setOutcome} />
        <div className="flex flex-col gap-1.5 lg:w-56">
          <Label htmlFor={adminSelect} className="text-[13px] font-medium text-muted-foreground">
            ادمین
          </Label>
          <div className="relative">
            <select
              id={adminSelect}
              value={adminId}
              onChange={(e) => setAdminId(e.target.value)}
              className="h-[50px] w-full appearance-none rounded-md border border-line bg-surface ps-4 pe-10 text-[15px] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              <option value="">همهٔ ادمین‌ها</option>
              {admins.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.username}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          </div>
        </div>
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={cmd} dir="ltr" onChange={(e) => setCmd(e.target.value)} placeholder="command" aria-label="جستجوی کار" className="ps-10 pe-11 font-mono" />
          {cmd && (
            <button type="button" aria-label="پاک کردن جستجو" onClick={() => setCmd("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <Card className="overflow-hidden">
        {audit.isPending ? (
          <ListSkeleton />
        ) : audit.isError && !rows.length ? (
          <LoadError error={audit.error} onRetry={() => audit.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">{outcome || adminId || command ? "با این فیلترها چیزی پیدا نشد." : "هنوز کاری ثبت نشده."}</p>
        ) : (
          <ul aria-busy={audit.isFetching}>
            {rows.map((a) => (
              <AuditRow key={a.id} action={a} />
            ))}
          </ul>
        )}
        <LoadMore hasMore={!!audit.hasNextPage} busy={audit.isFetchingNextPage} onMore={() => audit.fetchNextPage()} />
      </Card>
    </AdminPage>
  );
}

/** The outcome in a word and a shape: a check for done, a ring for refused, a cross for failed. */
function Outcome({ outcome }: { outcome: AuditOutcome }) {
  const label = OUTCOMES.find((o) => o.value === outcome)!.label;
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold",
        outcome === "Succeeded" && "bg-primary-soft text-primary",
        outcome === "Rejected" && "border border-line-strong text-muted-foreground",
        outcome === "Failed" && "bg-loss-soft text-loss",
      )}
    >
      {outcome === "Succeeded" ? (
        <Check className="size-3" strokeWidth={3} aria-hidden="true" />
      ) : outcome === "Failed" ? (
        <X className="size-3" strokeWidth={3} aria-hidden="true" />
      ) : (
        <span className="size-2 rounded-full border-[1.5px] border-current" aria-hidden="true" />
      )}
      {label}
    </span>
  );
}

/** Pretty JSON when the payload is JSON, as-is otherwise. */
const pretty = (s: string) => {
  try {
    return JSON.stringify(JSON.parse(s), null, 2);
  } catch {
    return s;
  }
};

function AuditRow({ action: a }: { action: AuditAction }) {
  const detail = a.payload || a.error || a.permission;
  return (
    <li className="[&+&]:border-t [&+&]:border-line">
      <details className="group">
        <summary className={cn("flex list-none items-center gap-3 px-4 py-3 outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&::-webkit-details-marker]:hidden", detail && "cursor-pointer")}>
          <span className="min-w-0 flex-1">
            <bdi lang="en" dir="ltr" className="block truncate font-mono text-[13px] font-medium">
              {a.command}
            </bdi>
            <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <bdi lang="en" dir="ltr" className="font-mono">
                {a.adminUsername}
              </bdi>
              {a.target && (
                <>
                  <span aria-hidden="true">•</span>
                  <bdi lang="en" dir="ltr" className="max-w-48 truncate font-mono">
                    {a.target}
                  </bdi>
                </>
              )}
              <span aria-hidden="true">•</span>
              <time dateTime={a.occurredAtUtc}>{when.format(new Date(a.occurredAtUtc))}</time>
              <span className="hidden lg:inline">• {formatNumber(a.durationMs)} میلی‌ثانیه</span>
            </span>
          </span>
          <Outcome outcome={a.outcome} />
          {detail && <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />}
        </summary>
        {detail && (
          <div className="flex flex-col gap-2 border-t border-line bg-surface-2/60 px-4 py-3 text-xs">
            {a.error && <p className="text-loss">{a.error}</p>}
            {a.permission && (
              <p className="text-muted-foreground">
                دسترسی:{" "}
                <bdi lang="en" dir="ltr" className="font-mono text-foreground">
                  {a.permission}
                </bdi>
              </p>
            )}
            {a.payload && (
              <pre dir="ltr" lang="en" className="max-h-64 overflow-auto rounded-sm bg-background p-3 text-start font-mono text-[12px] leading-relaxed whitespace-pre-wrap">
                {pretty(a.payload)}
              </pre>
            )}
          </div>
        )}
      </details>
    </li>
  );
}
