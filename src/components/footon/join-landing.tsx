"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { AppShell } from "@/components/footon/app-shell";
import { Coin, CoinAmount } from "@/components/footon/coin";
import { KitAvatar } from "@/components/footon/kit-avatar";
import { LeagueBadge } from "@/components/footon/league-badge";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { TeamCrest } from "@/components/footon/team-crest";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCoins, splitPool } from "@/lib/economy";
import { dateKey } from "@/lib/football/fixtures";
import { formatNumber } from "@/lib/format";
import { useProgress } from "@/lib/gamification/queries";
import { lookupChallenge, useJoinByCode } from "@/lib/slips/challenges";
import { cn } from "@/lib/utils";

const noop = () => () => {};

/**
 * An invite link's page: who asked you in, which match, the entry and who's
 * already there, then the one lime action. Joined already → open it; closed →
 * say so. Short of coins → say how many, never push a purchase.
 */
export function JoinLanding({ code }: { code: string }) {
  const router = useRouter();
  const today = useSyncExternalStore(noop, () => dateKey(new Date()), () => null);
  const join = useJoinByCode();
  const balance = useProgress().data?.coins.free;
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data: c, isError } = useQuery({ queryKey: ["challenges", "code", code], enabled: !!today, queryFn: () => lookupChallenge(code, today!), retry: false });

  if (isError)
    return (
      <AppShell dock={false} className="justify-center">
        <p className="text-center text-[15px] font-semibold">این دعوت پیدا نشد</p>
        <p className="text-center text-sm text-muted-foreground">لینک اشتباهه یا چالش بسته شده.</p>
        <Button asChild variant="secondary" size="lg">
          <Link href="/challenges">چالش‌های من</Link>
        </Button>
      </AppShell>
    );
  if (!c)
    return (
      <AppShell dock={false} className="justify-center">
        <Skeleton className="h-72 w-full rounded-2xl" />
      </AppShell>
    );

  const m = c.match;
  const short = balance === undefined ? 0 : c.entry - balance;
  const open = c.status === "invited";
  const accept = async () => {
    setBusy(true);
    setFailed(false);
    const id = await join(code);
    setBusy(false);
    if (id) router.replace(`/challenges/${id}`);
    else setFailed(true);
  };

  const players = c.members.length + (open ? 1 : 0);
  const first = splitPool(c.entry, Math.max(players, 2)).payouts[0];
  const notch = "absolute top-1/2 size-6 -translate-y-1/2 rounded-full border border-line-strong bg-background";

  return (
    <AppShell dock={false} className="justify-center gap-4">
      {/* the invite as a matchday ticket on a floodlit canvas: who asked, the match, the stub with the numbers */}
      <section className="floodlight relative isolate overflow-hidden rounded-3xl border border-line-strong bg-surface">
        <PitchMarkings />
        <div className="flex flex-col items-center gap-3 px-5 pt-7 pb-6 text-center">
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-line-raised bg-surface-2 px-3.5 text-[13px] font-semibold text-muted-foreground">
            <span className="size-2 rounded-full bg-live" aria-hidden="true" />
            دعوت به چالش
          </span>
          <LeagueBadge name={c.name} size="lg" />
          <div>
            <h1 className="font-display text-[30px] leading-tight font-bold">{c.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{c.from ? `${c.from.name} دعوتت کرده` : "یکی از دوستات دعوتت کرده"}</p>
          </div>
        </div>

        <div className="relative" aria-hidden="true">
          <span className={cn(notch, "-start-3")} />
          <span className={cn(notch, "-end-3")} />
          <div className="mx-6 border-t border-dashed border-line-strong" />
        </div>

        <div className="flex flex-col gap-5 px-5 pt-5 pb-5">
          {/* the two sides facing off: home on the start side, kickoff between */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex flex-col items-center gap-1.5 text-center">
              <TeamCrest code={m.home.code} colors={m.home.colors} logo={m.home.logo} size="xl" />
              <span className="text-[13px] leading-snug font-semibold">{m.home.name}</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className="font-display text-[30px] leading-none font-bold">{m.kickoff}</span>
              <span className="text-xs font-medium text-muted-foreground">{m.day ?? "امروز"}</span>
            </div>
            <div className="flex flex-col items-center gap-1.5 text-center">
              <TeamCrest code={m.away.code} colors={m.away.colors} logo={m.away.logo} size="xl" />
              <span className="text-[13px] leading-snug font-semibold">{m.away.name}</span>
            </div>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface-2/60 py-3 text-center rtl:divide-x-reverse">
            <div className="flex flex-col items-center gap-1 px-1">
              <dt className="text-[11px] text-muted-foreground">ورودی هر نفر</dt>
              <dd>
                <CoinAmount value={c.entry} className="text-base" />
                <span className="sr-only">سکه</span>
              </dd>
            </div>
            <div className="flex flex-col items-center gap-1 px-1">
              <dt className="text-[11px] text-muted-foreground">جایزهٔ اول</dt>
              <dd>
                <CoinAmount value={first} className="text-base" />
                <span className="sr-only">سکه</span>
              </dd>
            </div>
            <div className="flex flex-col items-center gap-1 px-1">
              <dt className="text-[11px] text-muted-foreground">تو لیگ</dt>
              <dd className="flex items-center gap-1.5">
                <span className="flex">
                  {c.members.slice(0, 3).map((initial, i) => (
                    <KitAvatar key={`${initial}-${i}`} initial={initial} size="sm" className={i > 0 ? "-ms-2" : undefined} />
                  ))}
                </span>
                <span className="font-display text-base font-bold">{formatNumber(c.members.length)}</span>
                <span className="sr-only">نفر</span>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {open ? (
        short > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <Button size="lg" className="w-full" disabled>
              {formatNumber(short)} سکه کم داری
            </Button>
            <Link href="/wallet" className="text-sm font-semibold text-muted-foreground underline underline-offset-3">
              راه‌های گرفتن سکه
            </Link>
          </div>
        ) : (
          <Button size="lg" className="w-full justify-between ps-5 pe-4" disabled={busy} onClick={accept}>
            <span>{busy ? "صبر کن…" : "بپیوند به چالش"}</span>
            <span className="flex items-center gap-1 font-display text-base font-bold">
              {formatCoins(c.entry)}
              <Coin className="size-4 text-[8px]" />
            </span>
          </Button>
        )
      ) : c.status === "joined" || c.status === "finished" ? (
        // replace, so the invite page isn't left in the history for Back to land on
        <Button size="lg" className="w-full" onClick={() => router.replace(`/challenges/${c.id}`)}>
          قبلاً عضو شدی. باز کردن چالش
        </Button>
      ) : (
        <p className="text-center text-sm text-muted-foreground">این چالش بسته شده. چیزی ازت کم نشد.</p>
      )}
      {failed && (
        <p role="alert" className="text-center text-xs text-muted-foreground">
          نشد که بپیوندی. دوباره امتحان کن.
        </p>
      )}
      {open && <p className="text-center text-xs text-muted-foreground">برنده را امتیاز تعیین می‌کنه؛ مبلغ شرط هیچ‌وقت رتبه‌ات را عوض نمی‌کنه.</p>}
    </AppShell>
  );
}
