"use client";

import { useState } from "react";

import { Card } from "@/components/ui/card";
import type { AdminFeedback } from "@/lib/admin/api";
import { FEEDBACK_PAGE_SIZE, useAdminFeedback } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/format";
import { AdminPage, Pagination } from "./kit";
import { ListSkeleton, LoadError } from "./remote";

const when = new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" });

/** Notes players sent from the About page, newest first. Read-only. */
export function FeedbackAdmin() {
  const [page, setPage] = useState(1);
  const list = useAdminFeedback(page);
  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;

  return (
    <AdminPage title="بازخوردها" note="پیام‌هایی که بازیکن‌ها از صفحهٔ «ما کی هستیم» فرستادن. فقط خوندنیه.">
      <Card className="overflow-hidden">
        <div aria-hidden="true" className="border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground">
          پیام‌ها{list.isSuccess && <> • {formatNumber(total)}</>}
        </div>
        {list.isPending ? (
          <ListSkeleton />
        ) : list.isError && !rows.length ? (
          <LoadError error={list.error} onRetry={() => list.refetch()} />
        ) : rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">هنوز پیامی نرسیده.</p>
        ) : (
          <ul aria-busy={list.isFetching}>
            {rows.map((f) => (
              <FeedbackRow key={f.id} feedback={f} />
            ))}
          </ul>
        )}
        <Pagination
          paged={{
            page,
            pages: Math.max(1, Math.ceil(total / FEEDBACK_PAGE_SIZE)),
            size: FEEDBACK_PAGE_SIZE,
            total,
            items: rows,
            setPage,
          }}
        />
      </Card>
    </AdminPage>
  );
}

function FeedbackRow({ feedback: f }: { feedback: AdminFeedback }) {
  return (
    <li className="flex flex-col gap-2 px-4 py-3.5 [&+&]:border-t [&+&]:border-line">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <bdi lang="en" dir="ltr" className="font-mono text-[13px] font-semibold">
          {f.username}
        </bdi>
        <time dateTime={f.submittedAtUtc} className="text-xs text-muted-foreground">
          {when.format(new Date(f.submittedAtUtc))}
        </time>
      </div>
      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{f.text}</p>
      {f.contact && (
        <p className="text-xs text-muted-foreground">
          راه ارتباط:{" "}
          <bdi lang="en" dir="ltr" className="font-mono text-foreground">
            {f.contact}
          </bdi>
        </p>
      )}
    </li>
  );
}
