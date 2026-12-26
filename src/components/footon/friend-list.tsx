"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";

import { EmptyState } from "@/components/footon/empty-state";
import { PerformanceView } from "@/components/footon/performance";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { useFriendPerformance } from "@/lib/profile/api";

export type FriendClub = { id: number; name: string; logo?: string };
export type Friend = { id: string; username: string; name?: string; clubs: FriendClub[] };

/** Crests shown before the rest fold into «+N». */
const SHOWN = 3;

const friendName = (f: Friend) => f.name?.trim() || f.username;

/**
 * A friend's favourite clubs as a row of overlapping crests (the first club on top), each on a light disc so dark
 * crests still read on the dark card. More than three: the first two and a «+N» disc. One `aria-label` names them all.
 */
function ClubStack({ clubs }: { clubs: FriendClub[] }) {
  const shown = clubs.length > SHOWN ? clubs.slice(0, SHOWN - 1) : clubs;
  const rest = clubs.length - shown.length;
  const names = clubs.map((c) => c.name).join("، ");
  return (
    <span role="img" aria-label={`باشگاه‌های محبوب: ${names}`} title={names} className="flex shrink-0 items-center">
      {shown.map((c, i) => (
        <span
          key={c.id}
          style={{ zIndex: shown.length - i }}
          className="relative -ms-2 flex size-8 items-center justify-center rounded-full bg-foreground/95 ring-2 ring-surface first:ms-0"
        >
          {c.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo} alt="" loading="lazy" className="size-[22px] object-contain" />
          ) : (
            <span className="font-display text-[11px] font-bold text-background">{c.name.slice(0, 1)}</span>
          )}
        </span>
      ))}
      {rest > 0 && (
        <span className="relative -ms-2 flex size-8 items-center justify-center rounded-full bg-surface-3 font-display text-[12px] font-bold text-muted-foreground ring-2 ring-surface">
          +{formatNumber(rest)}
        </span>
      )}
    </span>
  );
}

/** Shaped like the profile's performance blocks, so the sheet doesn't jump when they arrive. */
function FriendPerformanceSkeleton({ name }: { name: string }) {
  return (
    <div role="status" className="flex flex-col gap-[18px]">
      <span className="sr-only">در حال آوردن کارنامهٔ {name}…</span>
      <Skeleton className="h-[184px] rounded-2xl" />
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line [&>*:nth-child(-n+2)]:border-b [&>*:nth-child(-n+2)]:border-line [&>*:nth-child(odd)]:border-e [&>*:nth-child(odd)]:border-line">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2 p-4">
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3.5 w-20" />
          </div>
        ))}
      </div>
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </div>
  );
}

function FriendPerformance({ friend }: { friend: Friend }) {
  const name = friendName(friend);
  const { data, isPending, isError, isFetching, refetch } = useFriendPerformance(friend.id);

  if (isPending) return <FriendPerformanceSkeleton name={name} />;
  if (isError || !data)
    return (
      <div role="alert" className="bg-dots flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong px-5 py-8 text-center">
        <p className="text-sm text-muted-foreground">الان نمی‌تونیم کارنامهٔ {name} را بیاریم. چند لحظهٔ دیگه دوباره بیا.</p>
        <Button variant="secondary" size="sm" disabled={isFetching} onClick={() => void refetch()}>
          {isFetching ? "صبر کن…" : "دوباره امتحان کن"}
        </Button>
      </div>
    );
  return <PerformanceView data={data} own={false} />;
}

/** Profile's Friends tab: one divided card, one row per friend (initial, name, @username, their favourite clubs as crests). Tapping a friend opens their prediction record in a sheet. */
export function FriendList({ friends }: { friends: Friend[] }) {
  const [selected, setSelected] = useState<Friend | null>(null);
  const [open, setOpen] = useState(false);

  if (!friends.length)
    return <EmptyState title="هنوز دوستی اینجا نیست" body="یک چالش بساز و دوستانت را دعوت کن." action={{ label: "ساختن چالش", href: "/challenges/new" }} />;

  return (
    <section aria-labelledby="friends-title" className="flex flex-col gap-2">
      <h2 id="friends-title" className="px-1 text-[13px] font-medium text-muted-foreground">
        {formatNumber(friends.length)} دوست
      </h2>
      <Card className="overflow-hidden">
        <ul>
          {friends.map((f) => {
            const name = friendName(f);
            return (
              <li key={f.id} className="[&+&]:border-t [&+&]:border-line">
                <button
                  type="button"
                  onClick={() => {
                    setSelected(f);
                    setOpen(true);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3.5 text-start outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60 active:bg-surface-2"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-3 font-display text-base font-bold" aria-hidden="true">
                    {name.slice(0, 1).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold">{name}</p>
                    {name !== f.username && (
                      <p dir="ltr" lang="en" className="truncate text-end font-mono text-[11px] font-medium text-muted-foreground">
                        @{f.username}
                      </p>
                    )}
                  </div>
                  {f.clubs.length > 0 && <ClubStack clubs={f.clubs} />}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
                  <span className="sr-only">دیدن کارنامه</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        {selected && (
          <DialogContent className="gap-4">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-3 font-display text-lg font-bold"
                >
                  {friendName(selected).slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate text-[20px]">{friendName(selected)}</DialogTitle>
                  <DialogDescription className="mt-0.5 truncate text-xs">
                    {friendName(selected) !== selected.username ? (
                      <span dir="ltr" lang="en" className="font-mono text-[11px] font-medium">
                        @{selected.username}
                      </span>
                    ) : (
                      "کارنامه‌اش"
                    )}
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <FriendPerformance friend={selected} />
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
