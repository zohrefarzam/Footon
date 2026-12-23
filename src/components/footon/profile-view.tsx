import Link from "next/link";
import { ChevronLeft, LogOut } from "lucide-react";

import { AboutShortcutArt } from "@/components/footon/about-art";
import { AppShell } from "@/components/footon/app-shell";
import { RankStrip } from "@/components/footon/division-card";
import { FormBars, type Outcome } from "@/components/footon/form-bars";
import { MyClubLink } from "@/components/footon/gamification/club-page";
import { LevelCard } from "@/components/footon/gamification/level-card";
import { PinnedBadges } from "@/components/footon/gamification/pinned-badges";
import { StreakCounter } from "@/components/footon/gamification/streak";
import { LogoutDialog } from "@/components/footon/logout-button";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { Card } from "@/components/ui/card";
import { HashTabs } from "@/components/footon/hash-tabs";
import { TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ordinal } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

export type ProfileCard = { name: string; points: number; pointsLabel: string; rank?: number; size: number; week: number; promote: number; relegate: number };
export type ProfileForm = { results: Outcome[]; wins: number; losses: number; voids: number };

/** Profile: the silver division card, then Stats • Performance • Badges • Clubs • Friends. The data comes in as props (mock or server); `clubs` is the Clubs tab. */
export function ProfileView({
  card,
  form,
  clubs,
  friends,
  performance,
  account,
}: {
  card: ProfileCard;
  form: ProfileForm;
  clubs: React.ReactNode;
  /** The Friends tab. */
  friends: React.ReactNode;
  /** The «عملکرد» tab (`PerformanceView`); `/me#performance` opens on it. */
  performance: React.ReactNode;
  /** Signed in (backend): who you are, at the top of the card, with the log-out pill. Without it the card keeps its decorative avatar. */
  account?: { name: string; initial: string; avatarUrl?: string; sub?: string };
}) {
  // mock mode has no account: the card still says "you", just without a log-out
  const me = account ?? { name: "تو", initial: "ت", avatarUrl: undefined, sub: undefined };
  return (
    <AppShell className="gap-4 pt-3.5">
      {/* no title bar: the dock names the tab. ponytail: the division card + tabs instead of eight stacked cards */}
      <h1 className="sr-only">پروفایل</h1>

      {/* Silver division card — a silver trading card, tilts slightly on hover. Kept short: who you are, two numbers, the strip, one caption line. */}
      <div className="group perspective-[900px]">
        <section className="relative isolate overflow-hidden rounded-3xl bg-silver p-4 text-background shadow-[0_24px_50px_-24px_rgb(201_212_206/0.35)] transition-transform duration-500 ease-spring-soft group-hover:-translate-y-0.5 group-hover:rotate-x-6 group-hover:-rotate-y-8 [--pitch-line:rgb(6_20_15/0.12)]">
          <PitchMarkings variant="box" className="-z-10" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-background font-display text-base font-bold text-silver" aria-hidden="true">
                {me.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={me.avatarUrl} alt="" className="size-full object-cover" />
                ) : (
                  me.initial
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] leading-tight font-bold">{me.name}</p>
                {me.sub && (
                  <p dir="ltr" lang="en" className="truncate text-end font-mono text-[11px] font-medium opacity-70">
                    {me.sub}
                  </p>
                )}
              </div>
            </div>
            {account && (
              <LogoutDialog>
                <button
                  type="button"
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-background px-3.5 text-[13px] font-semibold text-silver outline-none transition-transform duration-150 ease-spring focus-visible:ring-[3px] focus-visible:ring-background/60 active:scale-95"
                >
                  <LogOut className="size-4 rtl:-scale-x-100" aria-hidden="true" />
                  خروج
                </button>
              </LogoutDialog>
            )}
          </div>

          {/* points and place on one line: the two numbers this card is for */}
          <dl className="mt-3 flex items-end justify-between gap-4">
            <div className="flex flex-col-reverse">
              <dt className="text-xs font-semibold opacity-70">{card.pointsLabel}</dt>
              {/* a Persian zero is a dot at this size, so an empty week reads as a dash */}
              <dd className="font-display text-[44px] leading-[1.05] font-bold" aria-label={`${formatNumber(card.points)} امتیاز`}>
                <span aria-hidden="true">{card.points ? formatNumber(card.points) : "—"}</span>
              </dd>
            </div>
            <div className="flex flex-col-reverse items-end text-end">
              <dt className="text-xs font-semibold opacity-70">{card.rank ? `از ${formatNumber(card.size)} بازیکن` : "بازیکن در دسته"}</dt>
              <dd className="font-display text-[28px] leading-[1.1] font-bold">{card.rank ? ordinal(card.rank) : formatNumber(card.size)}</dd>
            </div>
          </dl>

          {card.rank ? <RankStrip rank={card.rank} size={card.size} promote={card.promote} relegate={card.relegate} tone="light" className="mt-3" /> : null}

          <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold">
            <span className="opacity-70">
              دستهٔ {card.name} • هفتهٔ {formatNumber(card.week)}
            </span>
            <Link href="/leaderboard" className="group/row -my-3 flex items-center gap-0.5 py-3 font-bold outline-none focus-visible:underline">
              دیدن جدول
              <ChevronLeft className="size-3.5 transition-transform duration-150 rtl:rotate-0 ltr:rotate-180 rtl:group-hover/row:-translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      <HashTabs defaultValue="stats" values={["stats", "performance", "badges", "clubs", "friends"]} className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="stats">آمار</TabsTrigger>
          <TabsTrigger value="performance">عملکرد</TabsTrigger>
          <TabsTrigger value="badges">نشان‌ها</TabsTrigger>
          <TabsTrigger value="clubs">تیم‌ها</TabsTrigger>
          <TabsTrigger value="friends">دوستان</TabsTrigger>
        </TabsList>

        <TabsContent value="stats" className="flex flex-col gap-3">
          <div id="level" className="scroll-mt-24">
            <LevelCard />
          </div>
          <StreakCounter />
          <Card className="gap-3 p-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-semibold">وضعیت اخیر</h2>
              <p className="text-xs text-muted-foreground">
                <span className="font-display text-sm font-bold text-win">{formatNumber(form.wins)}</span> برد •{" "}
                <span className="font-display text-sm font-bold text-loss">{formatNumber(form.losses)}</span> باخت •{" "}
                <span className="font-display text-sm font-bold">{formatNumber(form.voids)}</span> باطل
              </p>
            </div>
            <FormBars results={form.results} fill className="h-12" />
          </Card>
        </TabsContent>

        <TabsContent value="performance">{performance}</TabsContent>

        <TabsContent value="badges" className="flex flex-col gap-4">
          <PinnedBadges />
          <MyClubLink />
        </TabsContent>

        <TabsContent value="clubs">
          {clubs}
        </TabsContent>

        <TabsContent value="friends">
          {friends}
        </TabsContent>
      </HashTabs>

      <Link
        href="/about"
        className="group flex min-h-[76px] items-center gap-3.5 rounded-2xl border border-line-raised bg-surface-2 p-3 pe-4 outline-none transition-[border-color,background-color,transform] duration-200 ease-spring hover:border-primary-line hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-[0.99]"
      >
        <AboutShortcutArt className="size-14 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">ما کی هستیم؟</span>
          <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">قصهٔ لاکی فن و راه فرستادن نظر</span>
        </span>
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-muted-foreground transition-colors duration-150 group-hover:bg-surface-4 group-hover:text-foreground"
        >
          <ChevronLeft className="size-4 transition-transform duration-150 rtl:rotate-0 rtl:group-hover:-translate-x-0.5 ltr:rotate-180" />
        </span>
      </Link>
    </AppShell>
  );
}
