"use client";

import { useState } from "react";
import { Check, Copy, Search, X } from "lucide-react";

import { Coin, CoinAmount } from "@/components/footon/coin";
import { SegmentedTabs } from "@/components/footon/segmented-tabs";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { AdminUser } from "@/lib/admin/users";
import { useAdmin } from "@/lib/admin/store";
import { formatCoins } from "@/lib/economy";
import { formatNumber, formatPercent, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Pagination, useIsDesktop, usePaged } from "./kit";

const when = (iso: string) => new Date(iso).toLocaleString("fa-IR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const rtf = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });
/** «۲ ساعت پیش»; past a week, the date. */
const ago = (iso: string) => {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 60) return rtf.format(-Math.max(min, 1), "minute");
  if (min < 60 * 24) return rtf.format(-Math.round(min / 60), "hour");
  if (min < 60 * 24 * 7) return rtf.format(-Math.round(min / 1440), "day");
  return new Date(iso).toLocaleDateString("fa-IR", { day: "numeric", month: "long" });
};
const accuracy = (u: AdminUser) => (u.predictions ? Math.round((u.right / u.predictions) * 100) : null);

/** Name, phone or Telegram id; Persian digits in the query work too. */
export const matchesUser = (u: AdminUser, q: string) => {
  const s = toLatinDigits(q.trim()).toLowerCase();
  return !s || u.name.includes(q.trim()) || u.phone.includes(s) || !!u.telegram?.toLowerCase().includes(s);
};

const SORTS = ["فعالیت تازه", "سکهٔ بیشتر", "سطح بالاتر"] as const;
type Sort = (typeof SORTS)[number];
const BY: Record<Sort, (a: AdminUser, b: AdminUser) => number> = {
  "فعالیت تازه": (a, b) => b.lastSeen.localeCompare(a.lastSeen),
  "سکهٔ بیشتر": (a, b) => b.coins - a.coins,
  "سطح بالاتر": (a, b) => b.level - a.level,
};

/** User · level · accuracy · coins · last seen on desktop; phones fold level + last seen into the caption. */
const COLS = "grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[40px_minmax(0,1fr)_64px_72px_110px_110px]";

function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-surface-3 font-semibold", className)}>
      {name.trim()[0]}
    </span>
  );
}

function Coins({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-display text-[15px] font-bold text-live">
      {formatCoins(value)}
      <Coin className="size-3.5 text-[7px]" />
    </span>
  );
}

/** A contact line that copies itself: the phone or Telegram id, mono and LTR. */
function CopyLine({ label, value }: { label: string; value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={`کپی ${label}: ${value}`}
      onClick={() => navigator.clipboard?.writeText(value).then(() => (setDone(true), setTimeout(() => setDone(false), 1500)))}
      className="flex h-8 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3 text-[13px] outline-none transition-colors hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
    >
      <span dir="ltr" className="font-mono">
        {value}
      </span>
      {done ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : <Copy className="size-3.5 text-muted-foreground" aria-hidden="true" />}
      <span className="sr-only" aria-live="polite">
        {done ? "کپی شد" : ""}
      </span>
    </button>
  );
}

function Stat({ label, value, children }: { label: string; value: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 bg-surface px-3 py-3">
      <span className="font-display text-[22px] leading-none font-bold">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/** One user: who, how to reach them, how they play, what they did. The sheet passes its Radix title parts; the desktop panel plain headings. */
function Profile({ user, Title, Description }: { user: AdminUser; Title: React.ElementType; Description: React.ElementType }) {
  const acc = accuracy(user);
  return (
    <>
      <div className="flex items-center gap-3">
        <Initials name={user.name} className="size-14 text-xl" />
        <div className="min-w-0">
          <Title className="truncate text-[19px] font-bold">{user.name}</Title>
          <Description className="text-[13px] text-muted-foreground" suppressHydrationWarning>
            عضو از {when(user.joined)} • آخرین بار {ago(user.lastSeen)}
          </Description>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <CopyLine label="شماره" value={user.phone} />
        {user.telegram && <CopyLine label="آیدی تلگرام" value={`@${user.telegram}`} />}
      </div>
      <Card className="grid grid-cols-3 gap-px overflow-hidden bg-line">
        <Stat label="سطح" value={formatNumber(user.level)} />
        <Stat label="سکه" value={<span className="text-live">{formatCoins(user.coins)}</span>} />
        <Stat label="زنجیره" value={formatNumber(user.streak)} />
        <Stat label="پیش‌بینی" value={formatNumber(user.predictions)} />
        <Stat label="درست" value={formatNumber(user.right)} />
        <Stat label="دقت" value={acc == null ? "-" : formatPercent(acc)}>
          {acc != null && (
            <span role="img" aria-label={`دقت ${formatPercent(acc)}`} className="mt-1 h-1 overflow-hidden rounded-full bg-track">
              <span className="block h-full rounded-full bg-muted-foreground" style={{ width: `${acc}%` }} />
            </span>
          )}
        </Stat>
      </Card>
      <h3 className="text-[13px] font-medium text-muted-foreground">فعالیت‌ها</h3>
      <Card className="overflow-hidden">
        {user.activity.length === 0 && <p className="px-4 py-5 text-center text-sm text-muted-foreground">هنوز کاری نکرده.</p>}
        <ol aria-label={`فعالیت‌های ${user.name}`}>
          {user.activity.map((a) => (
            <li key={a.at + a.text} className="relative flex items-center gap-3 py-3 ps-8 pe-4 [&+&]:border-t [&+&]:border-line">
              <span aria-hidden="true" className="absolute start-4 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-dim-strong" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm">{a.text}</span>
                <span className="block text-xs text-muted-foreground">{when(a.at)}</span>
              </span>
              {a.coins != null && <CoinAmount value={a.coins} signed className="text-sm" />}
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}

export function UsersAdmin() {
  const users = useAdmin((s) => s.users);
  const desktop = useIsDesktop();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>(SORTS[0]);
  const [picked, setPicked] = useState<AdminUser | null>(null);
  const shown = users.filter((u) => matchesUser(u, q)).toSorted(BY[sort]);
  const paged = usePaged(shown, 10, `${q}|${sort}`);
  // desktop always shows someone: the pick if it is still in the list, else the first match
  const current = picked && shown.includes(picked) ? picked : desktop ? (shown[0] ?? null) : null;

  return (
    <AdminPage title="کاربران" note="مشخصات هر کاربر و کارهایی که توی اپ کرده.">
      <div className="flex flex-col gap-[18px] lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم، شماره یا آیدی تلگرام" aria-label="جستجوی کاربر" className="ps-10 pe-11" />
              {q && (
                <button type="button" aria-label="پاک کردن جستجو" onClick={() => setQ("")} className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60">
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
            <SegmentedTabs label="ترتیب" options={SORTS} value={sort} onValueChange={setSort} className="lg:w-[340px]" />
          </div>

          <Card className="overflow-hidden">
            <div aria-hidden="true" className={cn(COLS, "hidden border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid")}>
              <span className="col-span-2">کاربر • {formatNumber(shown.length)}</span>
              <span>سطح</span>
              <span>دقت</span>
              <span>سکه</span>
              <span>آخرین بار</span>
            </div>
            <p className="border-b border-line px-4 py-2.5 text-xs text-muted-foreground lg:sr-only" aria-live="polite">
              {formatNumber(shown.length)} کاربر
            </p>
            {shown.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">کاربری با «{q}» پیدا نشد.</p>}
            {paged.items.map((u) => {
              const acc = accuracy(u);
              const selected = desktop && current?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  aria-current={selected || undefined}
                  aria-label={`دیدن ${u.name}`}
                  onClick={() => setPicked(u)}
                  className={cn(
                    COLS,
                    "w-full px-4 py-3 text-start outline-none transition-colors hover:bg-surface-hover aria-[current=true]:bg-primary-soft focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&+&]:border-t [&+&]:border-line",
                  )}
                >
                  <Initials name={u.name} className="size-10" />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold">{u.name}</span>
                    <span className="block truncate text-xs text-muted-foreground" suppressHydrationWarning>
                      <span className="lg:hidden">سطح {formatNumber(u.level)} • {ago(u.lastSeen)}</span>
                      <span dir="ltr" className="hidden font-mono lg:inline">
                        {u.telegram ? `@${u.telegram}` : u.phone}
                      </span>
                    </span>
                  </span>
                  <span className="hidden font-display text-[15px] font-bold lg:block">{formatNumber(u.level)}</span>
                  <span className="hidden font-display text-[15px] font-bold lg:block">{acc == null ? "-" : formatPercent(acc)}</span>
                  <Coins value={u.coins} />
                  <span className="hidden text-[13px] text-muted-foreground lg:block" suppressHydrationWarning>
                    {ago(u.lastSeen)}
                  </span>
                </button>
              );
            })}
            <Pagination paged={paged} />
          </Card>
        </div>

        {desktop && current && (
          <aside aria-label={`مشخصات ${current.name}`} className="sticky top-8 flex flex-col gap-3.5 rounded-2xl border border-line-raised bg-surface-2 p-5">
            <Profile key={current.id} user={current} Title="h2" Description="p" />
          </aside>
        )}
      </div>

      <Dialog open={!desktop && !!current} onOpenChange={(o) => !o && setPicked(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">{current && <Profile user={current} Title={DialogTitle} Description={DialogDescription} />}</DialogContent>
      </Dialog>
    </AdminPage>
  );
}
