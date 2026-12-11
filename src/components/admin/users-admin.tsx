"use client";

import { useRef, useState } from "react";
import { Ban, CalendarDays, Check, Copy, Mail, Phone, Search, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { adminErrorText, type AdminUser } from "@/lib/admin/api";
import { USERS_PAGE_SIZE, useAdminUsers, useSetSuspension, useSignOutOn401, useUserActivity } from "@/lib/admin/queries";
import { useAdmin } from "@/lib/admin/store";
import { formatNumber, toLatinDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, Chips, Pagination, SIDE_PANEL, TextField } from "./kit";
import { ListSkeleton, LoadError, LoadMore, useDebounced } from "./remote";

const when = (iso: string) => new Date(iso).toLocaleString("fa-IR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const day = (iso: string) => new Date(iso).toLocaleDateString("fa-IR", { day: "numeric", month: "long", year: "numeric" });
const suspended = (u: AdminUser) => !!u.suspendedUntilUtc && new Date(u.suspendedUntilUtc) > new Date();
/** «امروز», «دیروز», else the date: the heading of a day in the activity list. */
const dayHeading = (iso: string) => {
  const d = new Date(iso);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? "امروز" : days === 1 ? "دیروز" : d.toLocaleDateString("fa-IR", { weekday: "long", day: "numeric", month: "long" });
};
/** The most useful way to reach them. */
const contact = (u: AdminUser) => u.phoneNumber ?? u.email ?? "";

/** User · phone or email · registered · status on desktop; phones fold the contact and the date into the caption. */
const COLS = "grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 lg:grid-cols-[40px_minmax(0,1.2fr)_minmax(0,1fr)_140px_90px]";

function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-surface-3 font-semibold", className)}>
      {name.trim()[0]?.toUpperCase()}
    </span>
  );
}

/** One labelled fact; `copy` adds a button that copies the value (mono, left to right). */
function Fact({ icon: Icon, label, value, copy }: { icon: React.ElementType; label: string; value: string; copy?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-line">
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <span className="w-16 shrink-0 text-xs text-muted-foreground">{label}</span>
      <span className={cn("min-w-0 flex-1 truncate text-[14px]", copy && "text-end font-mono")} dir={copy ? "ltr" : undefined}>
        {value}
      </span>
      {copy && (
        <button
          type="button"
          aria-label={`کپی ${label}: ${value}`}
          onClick={() => navigator.clipboard?.writeText(value).then(() => (setDone(true), setTimeout(() => setDone(false), 1500)))}
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
        >
          {done ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          <span className="sr-only" aria-live="polite">
            {done ? "کپی شد" : ""}
          </span>
        </button>
      )}
    </div>
  );
}

/** The badge that says an account is suspended: an icon as well as the red, so colour isn't the only signal. */
function SuspendedBadge() {
  return (
    <Badge variant="loss" className="gap-1">
      <Ban className="size-3" aria-hidden="true" />
      معلق
    </Badge>
  );
}

const DAYS = [
  { value: "1", label: "۱ روز" },
  { value: "7", label: "۷ روز" },
  { value: "30", label: "۳۰ روز" },
];

/** Suspend for a while with a reason, or lift it. Suspending asks once more and says until when; the server answers before the card changes. */
function Suspension({ user }: { user: AdminUser }) {
  const [days, setDays] = useState("7");
  const [reason, setReason] = useState("");
  const [asking, setAsking] = useState(false);
  /** The end of the suspension, fixed on the first tap so the date shown is the date sent; null until then. */
  const [until, setUntil] = useState<string | null>(null);
  const set = useSetSuspension();
  const notify = useAdmin((s) => s.notify);
  useSignOutOn401(set.error);
  const run = (untilUtc: string | null, text: string) => set.mutate({ id: user.id, untilUtc, reason }, { onSuccess: () => notify(text) });
  const isOn = suspended(user);
  // a healthy account only shows a quiet link: suspending is rare, reading the activity is not
  if (!isOn && !asking)
    return (
      <Button variant="ghost" className="w-fit text-loss hover:text-loss" onClick={() => setAsking(true)}>
        <Ban aria-hidden="true" />
        تعلیق حساب…
      </Button>
    );
  return (
    <section aria-label="تعلیق حساب" className={cn("flex flex-col gap-3 rounded-xl border p-4", isOn ? "border-loss/40 bg-loss-soft" : "border-line bg-surface")}>
      {isOn ? (
        <>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Ban className="size-4 shrink-0 text-loss" aria-hidden="true" />
            حسابش تا {when(user.suspendedUntilUtc!)} معلقه
          </p>
          {user.suspensionReason && <p className="text-[13px] text-muted-foreground">دلیل: {user.suspensionReason}</p>}
          <Button variant="secondary" disabled={set.isPending} onClick={() => run(null, "تعلیق برداشته شد")}>
            برداشتن تعلیق
          </Button>
        </>
      ) : (
        <>
          <Chips label="تعلیق حساب برای" value={days} options={DAYS} onChange={(v) => (setDays(v), setUntil(null))} />
          <TextField label="دلیل (لازمه)" value={reason} onChange={setReason} required />
          {!reason.trim() && <p className="-mt-2 text-xs text-muted-foreground">بدون دلیل نمیشه حساب را معلق کرد.</p>}
          {until && <p className="text-[13px]">حسابش تا {when(until)} بسته میشه. مطمئنی؟</p>}
          <div className="flex gap-2">
            <Button
              variant="destructive"
              className="flex-1"
              disabled={set.isPending || !reason.trim()}
              onClick={() => (until ? run(until, "حساب معلق شد") : setUntil(new Date(Date.now() + Number(days) * 86_400_000).toISOString()))}
            >
              <Ban aria-hidden="true" />
              {until ? "آره، معلق کن" : "تعلیق"}
            </Button>
            <Button variant="ghost" disabled={set.isPending} onClick={() => (until ? setUntil(null) : setAsking(false))}>
              {until ? "نه" : "بیخیال"}
            </Button>
          </div>
        </>
      )}
      {set.isError && (
        <p role="alert" className="text-xs text-loss">
          {adminErrorText(set.error)}
        </p>
      )}
    </section>
  );
}

function Activity({ id, name }: { id: string; name: string }) {
  const q = useUserActivity(id);
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const missing = [...new Set(q.data?.pages.flatMap((p) => p.unavailable) ?? [])];
  return (
    <>
      <h3 className="text-[13px] font-medium text-muted-foreground">فعالیت‌ها</h3>
      <Card className="overflow-hidden">
        {q.isPending ? (
          <ListSkeleton rows={3} />
        ) : q.isError ? (
          <LoadError error={q.error} onRetry={() => q.refetch()} />
        ) : (
          <>
            {items.length === 0 && <p className="px-4 py-5 text-center text-sm text-muted-foreground">هنوز کاری نکرده.</p>}
            <ol aria-label={`فعالیت‌های ${name}`}>
              {items.map((a, i) => (
                <li key={`${a.at}-${a.kind}-${i}`}>
                  {(i === 0 || dayHeading(items[i - 1].at) !== dayHeading(a.at)) && (
                    <p className="border-t border-line bg-surface-2 px-4 py-1.5 text-xs font-medium text-muted-foreground first:border-t-0">{dayHeading(a.at)}</p>
                  )}
                  <div className="relative flex items-center gap-3 border-t border-line py-3 ps-8 pe-4 first:border-t-0">
                    <span aria-hidden="true" className="absolute start-4 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-dim-strong" />
                    <span className="min-w-0 flex-1">
                      <span dir="auto" title={a.summary} className="block line-clamp-2 text-start text-sm [overflow-wrap:anywhere]">
                        {a.summary}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {new Date(a.at).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })} •{" "}
                        <bdi lang="en" dir="ltr">
                          {a.source}
                        </bdi>
                      </span>
                    </span>
                  </div>
                </li>
              ))}
            </ol>
            <LoadMore hasMore={!!q.hasNextPage} busy={q.isFetchingNextPage} onMore={() => q.fetchNextPage()} />
          </>
        )}
      </Card>
      {missing.length > 0 && <p className="text-xs text-muted-foreground">این منبع‌ها جواب ندادن: {missing.join("، ")}</p>}
    </>
  );
}

/** One user: who, how to reach them, whether they are suspended, what they did. The sheet passes its Radix title parts; the desktop panel plain headings. */
function Profile({ user, Title, Description }: { user: AdminUser; Title: React.ElementType; Description: React.ElementType }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <Initials name={user.username} className="size-14 text-xl" />
        <div className="min-w-0 flex-1">
          <Title className="truncate text-[19px] font-bold">
            <bdi dir="ltr">{user.username}</bdi>
          </Title>
          <Description className="text-[13px] text-muted-foreground">{suspended(user) ? "حسابش معلقه" : "حسابش فعاله"}</Description>
        </div>
        {suspended(user) && <SuspendedBadge />}
      </div>
      <Card className="overflow-hidden">
        <Fact icon={CalendarDays} label="ثبت‌نام" value={day(user.registeredAtUtc)} />
        {user.phoneNumber && <Fact icon={Phone} label="شماره" value={user.phoneNumber} copy />}
        {user.email && <Fact icon={Mail} label="ایمیل" value={user.email} copy />}
      </Card>
      {suspended(user) && <Suspension key={`${user.id}|${user.suspendedUntilUtc}`} user={user} />}
      <Activity id={user.id} name={user.username} />
      {!suspended(user) && <Suspension key={`${user.id}|${user.suspendedUntilUtc}`} user={user} />}
    </>
  );
}

/** Every player from the backend: search and paging on the server; a player can be suspended here. */
export function UsersAdmin() {
  const [q, setQ] = useState("");
  const search = useDebounced(toLatinDigits(q.trim()));
  // back to page 1 whenever the search changes
  const [at, setAt] = useState({ key: search, page: 1 });
  const page = at.key === search ? at.page : 1;
  const list = useAdminUsers({ search, page });
  const [pickedId, setPickedId] = useState<string | null>(null);
  const listTop = useRef<HTMLDivElement>(null);

  const rows = list.data?.items ?? [];
  const total = list.data?.totalCount ?? 0;
  const paged = {
    page,
    pages: Math.max(1, Math.ceil(total / USERS_PAGE_SIZE)),
    size: USERS_PAGE_SIZE,
    total,
    items: rows,
    setPage: (p: number) => {
      setAt({ key: search, page: p });
      listTop.current?.scrollIntoView({ block: "nearest" });
    },
  };
  const picked = rows.find((u) => u.id === pickedId);

  return (
    <AdminPage title="کاربران" note="مشخصات هر کاربر، تعلیق حساب و کارهایی که توی اپ کرده.">
      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="اسم کاربری، شماره یا ایمیل" aria-label="جستجوی کاربر" className="ps-10 pe-11" />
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

        <Card ref={listTop} className="scroll-mt-4 overflow-hidden">
          {list.isPending ? (
            <ListSkeleton rows={10} />
          ) : list.isError && !list.data ? (
            <LoadError error={list.error} onRetry={() => list.refetch()} />
          ) : (
            <>
              <div aria-hidden="true" className={cn(COLS, "hidden border-b border-line bg-surface-2 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid")}>
                <span className="col-span-2">کاربر • {formatNumber(total)}</span>
                <span>شماره یا ایمیل</span>
                <span>ثبت‌نام</span>
                <span>وضعیت</span>
              </div>
              <p className="border-b border-line px-4 py-2.5 text-xs text-muted-foreground lg:sr-only" aria-live="polite">
                {formatNumber(total)} کاربر
              </p>
              {rows.length === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">{search ? `کاربری با «${search}» پیدا نشد.` : "هنوز کاربری نیست."}</p>}
              <div aria-busy={list.isFetching} className={cn("transition-opacity", list.isPlaceholderData && "opacity-60")}>
                {rows.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    aria-label={`دیدن ${u.username}`}
                    onClick={() => setPickedId(u.id)}
                    className={cn(
                      COLS,
                      "w-full px-4 py-3 text-start outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 [&+&]:border-t [&+&]:border-line",
                    )}
                  >
                    <Initials name={u.username} className="size-10" />
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-semibold">
                        <bdi dir="ltr">{u.username}</bdi>
                      </span>
                      <span className="block truncate text-xs text-muted-foreground lg:hidden">
                        <bdi dir="ltr" className="font-mono">
                          {contact(u)}
                        </bdi>{" "}
                        • {day(u.registeredAtUtc)}
                      </span>
                    </span>
                    <span className="hidden truncate text-start text-[13px] text-muted-foreground lg:block">
                      <bdi dir="ltr" className="font-mono">
                        {contact(u)}
                      </bdi>
                    </span>
                    <span className="hidden text-[13px] text-muted-foreground lg:block">{day(u.registeredAtUtc)}</span>
                    <span>{suspended(u) ? <SuspendedBadge /> : <span className="hidden text-[13px] text-muted-foreground lg:inline">فعال</span>}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <Pagination paged={paged} />
        </Card>
      </div>

      <Dialog open={!!picked} onOpenChange={(o) => !o && setPickedId(null)}>
        <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", SIDE_PANEL)}>
          {picked && (
            <div className="flex flex-col gap-3.5">
              <Profile user={picked} Title={DialogTitle} Description={DialogDescription} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
