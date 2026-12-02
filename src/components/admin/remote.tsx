"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, Loader2, Lock, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { adminErrorText } from "@/lib/admin/api";
import { isForbidden } from "@/lib/admin/queries";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SIDE_PANEL } from "./kit";

/**
 * Pieces for the sections saved on the backend: the server answers before anything reads as saved,
 * so these sheets wait (busy Save, the server's own refusal under it) instead of closing at once.
 */

/** An edit sheet whose Save waits for the server. `error` is the last refusal, in words. */
export function ServerSheet({
  open,
  title,
  description,
  onClose,
  footer,
  error,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  footer: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", SIDE_PANEL)}>
        <DialogTitle>{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
        <div className="flex flex-col gap-3.5">{children}</div>
        <DialogFooter className="flex-row gap-2 lg:mt-auto">{footer}</DialogFooter>
        {error && (
          <p role="alert" className="text-center text-xs text-loss">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The lime Save of a `ServerSheet`: spinner and "صبر کن…" while the server answers. */
export function SaveButton({ busy, disabled, children, onClick }: { busy: boolean; disabled?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <Button className="flex-1" disabled={busy || disabled} onClick={onClick}>
      {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
      {busy ? "صبر کن…" : children}
    </Button>
  );
}

/** Rows that look like the list on its way. */
export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="دارم می‌گیرم" className="divide-y divide-line">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-3.5">
          <Skeleton className="size-[30px] rounded-[9px]" />
          <span className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-1/4" />
          </span>
        </div>
      ))}
    </div>
  );
}

/** A list that couldn't load: why, and a retry. A 403 says so plainly instead. */
export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (isForbidden(error)) {
    return (
      <Card variant="dashed" className="flex flex-col items-center gap-2 bg-dots px-4 py-10 text-center">
        <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
        <p className="text-[15px] font-semibold">اجازهٔ این بخش را نداری</p>
        <p className="text-[13px] text-muted-foreground">اگه لازمش داری، از یه ادمین دیگه بخواه دسترسی‌اش را بهت بده.</p>
      </Card>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <p className="text-sm text-muted-foreground">{adminErrorText(error)}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        <RotateCw aria-hidden="true" />
        دوباره
      </Button>
    </div>
  );
}

/** The footer of a cursor-paged list: one quiet "more" while the server has more. */
export function LoadMore({ hasMore, busy, onMore }: { hasMore: boolean; busy: boolean; onMore: () => void }) {
  if (!hasMore) return null;
  return (
    <div className="flex justify-center border-t border-line bg-surface-2/60 px-4 py-2.5">
      <Button variant="ghost" size="sm" disabled={busy} onClick={onMore} className="rounded-full text-muted-foreground">
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
        {busy ? "صبر کن…" : "بیشتر"}
      </Button>
    </div>
  );
}

/** A password the server shows once (new admin, reset): mono, left to right, with a copy button. */
export function OneTimePassword({ username, password }: { username: string; password: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line-strong bg-surface-2 p-3.5">
      <p className="text-[13px] text-muted-foreground">
        رمز موقت <bdi lang="en" dir="ltr" className="font-mono text-foreground">{username}</bdi>. فقط همین الان دیده میشه؛ کپی‌اش کن و بهش بده. بار اول که وارد بشه باید عوضش کنه.
      </p>
      <div className="flex items-center gap-2">
        <code dir="ltr" lang="en" className="min-w-0 flex-1 truncate rounded-sm bg-background px-3 py-2.5 font-mono text-[15px] font-medium select-all">
          {password}
        </code>
        <CopyButton text={password} />
      </div>
    </div>
  );
}


function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        await navigator.clipboard?.writeText(text).catch(() => null);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      <span aria-live="polite">{done ? "کپی شد" : "کپی"}</span>
    </Button>
  );
}

/** The value after it stops changing for `ms`, so typing sends one search, not one per key. */
export function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * The footer of a table the server pages with a cursor: the range on this page («۲۶–۵۰») on one side,
 * previous · page number · next on the other, in the same pill group as `Pagination`. The server sends no
 * total, so there's no "of N" and no jumping ahead; next is off once the server has nothing more.
 */
export function CursorPagination({
  index,
  size,
  count,
  hasNext,
  busy,
  onPage,
}: {
  /** Zero-based page shown now. */
  index: number;
  size: number;
  /** Rows on this page. */
  count: number;
  hasNext: boolean;
  busy: boolean;
  onPage: (index: number) => void;
}) {
  if (index === 0 && !hasNext) return null;
  const from = index * size + 1;
  const step =
    "flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold text-muted-foreground outline-none transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-35";
  return (
    <nav aria-label="صفحه‌ها" className="flex items-center justify-between gap-3 border-t border-line bg-surface-2/60 px-4 py-2.5">
      <span className="text-xs text-muted-foreground" aria-live="polite">
        <span className="font-display text-[13px] font-bold text-foreground">
          {count ? `${formatNumber(from)}–${formatNumber(from + count - 1)}` : formatNumber(0)}
        </span>{" "}
        ردیف
      </span>
      <span className="flex items-center gap-0.5 rounded-full border border-line-strong bg-surface p-0.5">
        <button type="button" disabled={index === 0 || busy} onClick={() => onPage(index - 1)} className={step} aria-label="صفحهٔ قبل">
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          <span className="hidden lg:inline">قبلی</span>
        </button>
        <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-primary-soft px-2 font-display text-[13px] font-bold text-primary ring-1 ring-primary-line" aria-current="page">
          <span className="sr-only">صفحهٔ </span>
          {formatNumber(index + 1)}
        </span>
        <button type="button" disabled={!hasNext || busy} onClick={() => onPage(index + 1)} className={step} aria-label="صفحهٔ بعد">
          <span className="hidden lg:inline">{busy ? "صبر کن…" : "بعدی"}</span>
          {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />}
        </button>
      </span>
    </nav>
  );
}
