"use client";

import { useId, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon, Loader2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { adminErrorText } from "@/lib/admin/api";
import { pageList } from "@/lib/admin/paging";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

const DESKTOP = "(min-width: 1024px)";
/** True at the `lg` breakpoint, where the shell has its sidebar. False on the server. */
export function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const q = matchMedia(DESKTOP);
      q.addEventListener("change", cb);
      return () => q.removeEventListener("change", cb);
    },
    () => matchMedia(DESKTOP).matches,
    () => false,
  );
}

/**
 * One admin screen: the title, one line on what it does, the screen's main action, then the content.
 * Phones reach the other sections from the top bar menu (`AdminShell`), so there is no back button here.
 */
export function AdminPage({ title, note, action, children }: { title: string; note: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <header className="flex items-center gap-3 lg:border-b lg:border-line lg:pb-5">
        <div className="min-w-0 flex-1">
          <h1 className="text-[22px] font-bold lg:text-[28px]">{title}</h1>
          <p className="text-[13px] text-muted-foreground lg:text-sm">{note}</p>
        </div>
        {action && <div className="hidden lg:block">{action}</div>}
      </header>
      {children}
      {action && <div className="flex flex-col lg:hidden">{action}</div>}
    </>
  );
}

export function TextField({ label, value, onChange, dir, required, className }: { label: string; value: string; onChange: (v: string) => void; dir?: "ltr"; /** The server needs it: says so to screen readers too. */ required?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input id={id} value={value} dir={dir} aria-required={required || undefined} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/**
 * Desktop: the sheet becomes a full-height panel on the end side (the left, in RTL), sliding in from it.
 * Physical `left` on purpose: the admin is RTL only, and `inset-x-0` on the sheet needs a physical override.
 */
export const SIDE_PANEL =
  "lg:inset-x-auto lg:left-0 lg:top-0 lg:bottom-0 lg:mx-0 lg:h-dvh lg:max-h-dvh lg:w-[460px] lg:max-w-[460px] lg:rounded-none lg:rounded-s-[28px] lg:border-b lg:px-6 lg:pt-6 lg:[&>span:first-child]:hidden lg:data-[state=open]:slide-in-from-left lg:data-[state=closed]:slide-out-to-left";

/**
 * The edit sheet every list uses: the form, then Delete (existing rows only) + the one lime Save.
 * `missing` says what blocks saving; while set, Save is disabled.
 */
export function EditSheet({
  open,
  isNew,
  noun,
  missing,
  onClose,
  onSave,
  onDelete,
  children,
}: {
  open: boolean;
  isNew: boolean;
  noun: string;
  missing?: string;
  onClose: () => void;
  onSave: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const notify = useAdmin((s) => s.notify);
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", SIDE_PANEL)}>
        <DialogTitle>{isNew ? `${noun} تازه` : `ویرایش ${noun}`}</DialogTitle>
        <div className="flex flex-col gap-3.5">{children}</div>
        <DialogFooter className="flex-row gap-2 lg:mt-auto">
          {!isNew && (
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                onDelete();
                notify(`${noun} حذف شد`);
              }}
            >
              حذف
            </Button>
          )}
          <Button
            className="flex-1"
            disabled={!!missing}
            onClick={() => {
              onSave();
              notify(isNew ? `${noun} اضافه شد` : "ذخیره شد");
            }}
          >
            {isNew ? "اضافه کن" : "ذخیره"}
          </Button>
        </DialogFooter>
        {missing && <p className="text-center text-xs text-muted-foreground">{missing}</p>}
      </DialogContent>
    </Dialog>
  );
}

/** Soft-lime chips for one pick out of a few. */
export function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Button key={o.value} type="button" size="sm" variant={o.value === value ? "soft" : "secondary"} aria-pressed={o.value === value} className="rounded-full" onClick={() => onChange(o.value)}>
            {o.label}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

/** On / off with its label, for a form. */
export function SwitchField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

/** One tappable row in a list card: title, caption, and an end slot. */
export function EditRow({
  title,
  caption,
  end,
  muted,
  selected,
  verb = "ویرایش",
  onClick,
}: {
  title: string;
  caption: React.ReactNode;
  end?: React.ReactNode;
  muted?: boolean;
  /** The row whose details are open beside the list (desktop). */
  selected?: boolean;
  verb?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected || undefined}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-start outline-none transition-colors hover:bg-surface-hover aria-[current=true]:bg-primary-soft focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&+&]:border-t [&+&]:border-line"
    >
      <span className={cn("min-w-0 flex-1", muted && "opacity-60")}>
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{caption}</span>
      </span>
      {end}
      <span className="text-xs font-semibold text-muted-foreground">{verb}</span>
    </button>
  );
}

/** A whole number. Takes Persian digits too; shows them Persian. Empty or junk reads as 0. */
export function NumberField({
  label,
  value,
  onChange,
  className,
  labelClassName,
  suffix,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  className?: string;
  labelClassName?: string;
  /** The unit, inside the field on the end («سکه»). */
  suffix?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id} className={cn("text-[13px] font-medium text-muted-foreground", labelClassName)}>
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          inputMode="numeric"
          aria-describedby={suffix ? `${id}-unit` : undefined}
          disabled={disabled}
          value={formatNumber(value)}
          onChange={(e) => onChange(Number.parseInt(toLatinDigits(e.target.value).replace(/\D/g, ""), 10) || 0)}
          className={cn("font-display disabled:opacity-50", suffix && "pe-14")}
        />
        {suffix && (
          <span id={`${id}-unit`} className="pointer-events-none absolute inset-y-0 end-3.5 flex items-center text-xs text-muted-foreground">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

const MAX_IMAGE = 2 * 1024 * 1024;

/** Checks a picked file's type and size, uploads it, and hands back its link; `error` says what was refused, `busy` while it travels. */
export function useImagePick(onChange: (v: string) => void, upload: (file: File) => Promise<string>) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pick = (file?: File) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return setError("فقط PNG، JPG یا WebP.");
    if (file.size > MAX_IMAGE) return setError("حجمش بیشتر از ۲ مگابایته. یه نسخهٔ کوچیک‌تر بده.");
    setError(null);
    setBusy(true);
    upload(file)
      .then(onChange)
      .catch((e) => setError(adminErrorText(e)))
      .finally(() => setBusy(false));
  };
  return { pick, error, busy };
}

/** An image picked from the computer (PNG, JPG or WebP, 2 MB max) and uploaded: `value` and `onChange` carry its link. */
export function ImageField({ label, hint, wide, value, onChange, upload }: { label: string; hint: string; wide?: boolean; value?: string; onChange: (v: string | undefined) => void; upload: (file: File) => Promise<string> }) {
  const id = useId();
  const { pick, error, busy } = useImagePick(onChange, upload);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <div className="flex items-center gap-3 rounded-md border border-dashed border-line-strong bg-dots p-3">
        <span className={cn("relative shrink-0 overflow-hidden rounded-sm border border-line-strong bg-surface-3", wide ? "h-[52px] w-[104px]" : "h-[78px] w-[52px]")}>
          {value ? <Image src={value} alt="" fill unoptimized sizes="104px" className="object-cover" /> : <ImageIcon className="absolute inset-0 m-auto size-5 text-muted-foreground" aria-hidden="true" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-xs leading-relaxed text-muted-foreground">PNG، JPG یا WebP تا ۲ مگابایت. {hint}</span>
          <span className="flex gap-2">
            <Button asChild size="sm" variant="secondary" aria-disabled={busy}>
              <label htmlFor={id} className={cn("cursor-pointer", busy && "pointer-events-none opacity-60")}>
                {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
                {busy ? "در حال آپلود…" : value ? "عوضش کن" : "انتخاب عکس"}
              </label>
            </Button>
            {value && !busy && (
              <Button type="button" size="sm" variant="ghost" onClick={() => onChange(undefined)}>
                برداشتن
              </Button>
            )}
          </span>
        </span>
        <input id={id} type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} className="sr-only" onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ""))} />
      </div>
      {error && (
        <p role="alert" className="text-xs text-loss">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * One page of `items`. `resetKey` is whatever narrows the list (search, filter, tab): when it changes,
 * the table goes back to page 1. A page past the end (after deletes) clamps to the last one.
 */
export function usePaged<T>(items: T[], size = 10, resetKey = "") {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = state.key === resetKey ? Math.min(state.page, pages) : 1;
  return {
    page,
    pages,
    size,
    total: items.length,
    items: items.slice((page - 1) * size, page * size),
    setPage: (p: number) => setState({ key: resetKey, page: p }),
  };
}

/**
 * The footer of a paged table: the range on one side («۱۱–۲۰ از ۴۵»), one pill group on the other
 * (previous · pages · next; phones swap the numbers for «۲ / ۵»). Hidden when it all fits on one page.
 */
export function Pagination({ paged, className }: { paged: ReturnType<typeof usePaged>; className?: string }) {
  const { page, pages, size, total, setPage } = paged;
  if (pages <= 1) return null;
  const step =
    "flex h-8 items-center gap-1 rounded-full px-2.5 text-[13px] font-semibold text-muted-foreground outline-none transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:pointer-events-none disabled:opacity-35";
  return (
    <nav aria-label="صفحه‌ها" className={cn("flex items-center justify-between gap-3 border-t border-line bg-surface-2/60 px-4 py-2.5", className)}>
      <span className="text-xs text-muted-foreground" aria-live="polite">
        <span className="font-display text-[13px] font-bold text-foreground">
          {formatNumber((page - 1) * size + 1)}–{formatNumber(Math.min(page * size, total))}
        </span>{" "}
        از {formatNumber(total)}
      </span>
      <span className="flex items-center gap-0.5 rounded-full border border-line-strong bg-surface p-0.5">
        <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className={step} aria-label="صفحهٔ قبل">
          <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
          <span className="hidden lg:inline">قبلی</span>
        </button>
        <span className="flex h-8 items-center px-2 font-display text-[13px] font-bold lg:hidden" aria-hidden="true">
          {formatNumber(page)} <span className="mx-1 font-normal text-muted-foreground">/</span> {formatNumber(pages)}
        </span>
        <span className="hidden items-center gap-0.5 lg:flex">
          {pageList(page, pages).map((p, i) =>
            p == null ? (
              <span key={`gap-${i}`} aria-hidden="true" className="w-5 text-center text-xs text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                aria-label={`صفحهٔ ${formatNumber(p)}`}
                aria-current={p === page ? "page" : undefined}
                onClick={() => setPage(p)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-full font-display text-[13px] font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  p === page ? "bg-primary-soft text-primary ring-1 ring-primary-line" : "text-muted-foreground hover:bg-surface-3 hover:text-foreground",
                )}
              >
                {formatNumber(p)}
              </button>
            ),
          )}
        </span>
        <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)} className={step} aria-label="صفحهٔ بعد">
          <span className="hidden lg:inline">بعدی</span>
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </button>
      </span>
    </nav>
  );
}
