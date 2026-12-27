"use client";

import { useEffect, useId, useRef } from "react";
import Link from "next/link";
import { CalendarRange, Check, ChevronRight, ListChecks } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import { Coin } from "@/components/footon/coin";
import { homeTile } from "@/components/footon/fantasy-unlock";
import { SectionHeading } from "@/components/footon/section-heading";
import { Card, CardRow } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/gamification/format";
import { useMissions } from "@/lib/gamification/queries";
import type { FeatureId, StarterMissionItem, WeeklyMission } from "@/lib/gamification/schemas";
import { copy } from "@/lib/gamification/strings";
import { track } from "@/lib/track";
import { cn } from "@/lib/utils";
import { CelebrationToast } from "./celebration-toast";
import { XpTrack } from "./level-progress-bar";
import { LockedFeatureGate } from "./locked-feature-gate";

function DoneCheck() {
  const reduce = useReducedMotion();
  return (
    <motion.span
      initial={reduce ? false : { scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 22 }}
    >
      <Check className="size-4" strokeWidth={2.6} />
    </motion.span>
  );
}

function MissionReward({ coins, muted }: { coins: number; muted?: boolean }) {
  return (
    <div aria-hidden="true" className={cn("flex shrink-0 flex-col items-end", muted && "opacity-60")}>
      <span className="inline-flex items-center gap-1 font-display text-[15px] leading-none font-bold text-live">
        <Coin className="size-3.5 text-[7px]" />
        {formatNumber(coins)}
      </span>
    </div>
  );
}

function StarterCard({ mission: m }: { mission: StarterMissionItem }) {
  return (
    <CardRow aria-label={copy.questAria(m.title, m.done ? 1 : 0, 1, m.done)} data-quest={m.id} className="items-start">
      <span
        aria-hidden="true"
        className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm", m.done ? "bg-primary-soft text-primary" : "bg-surface-3 text-foreground")}
      >
        {m.done ? <DoneCheck /> : <ListChecks className="size-4" strokeWidth={2.2} />}
      </span>
      <div aria-hidden="true" className="min-w-0 flex-1">
        <p className={cn("text-[15px] leading-snug font-semibold", m.done && "text-muted-foreground")}>{m.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{m.status || (m.done ? copy.questDone : copy.questOpen)}</p>
      </div>
      <MissionReward coins={m.reward} muted={m.done} />
    </CardRow>
  );
}

function WeeklyCard({ mission: m }: { mission: WeeklyMission }) {
  const done = m.progress >= m.target;
  return (
    <CardRow aria-label={copy.questAria(m.title, m.progress, m.target, done)} className="items-start">
      <span
        aria-hidden="true"
        className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-sm", done ? "bg-primary-soft text-primary" : "bg-surface-3 text-foreground")}
      >
        {done ? <DoneCheck /> : <CalendarRange className="size-4" strokeWidth={2.2} />}
      </span>
      <div aria-hidden="true" className="min-w-0 flex-1">
        <p className={cn("text-[15px] leading-snug font-semibold", done && "text-muted-foreground")}>{m.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {copy.questKind.weekly} • {done ? copy.questDone : copy.questInProgress}
        </p>
        {!done && (
          <div className="mt-2 flex items-center gap-2.5">
            <XpTrack pct={m.progress / m.target} className="flex-1" />
            <span className="shrink-0 font-display text-sm font-bold">
              {formatNumber(m.progress)}
              <span className="text-muted-foreground">/{formatNumber(m.target)}</span>
            </span>
          </div>
        )}
      </div>
      <MissionReward coins={m.reward} muted={done} />
    </CardRow>
  );
}

/** First-week starter missions from `/wallet/missions`, as one divided card. */
export function StarterMissionList({ title = copy.questsFirstWeek, className }: { title?: string; className?: string }) {
  const id = useId();
  const data = useMissions().data;
  const items = data?.starter.items ?? [];
  const done = items.filter((m) => m.done).length;
  const viewed = useRef(false);

  useEffect(() => {
    if (!data || viewed.current || items.length === 0) return;
    viewed.current = true;
    track("quest_list_viewed", { count: items.length });
  }, [data, items.length]);

  if (data && items.length === 0) return null;

  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-2.5", className)}>
      <SectionHeading
        id={id}
        title={title}
        meta={data && items.length > 0 ? <span className="ms-auto text-xs text-muted-foreground">{copy.doneOf(done, items.length)}</span> : undefined}
      />
      {data ? (
        <Card className="overflow-hidden">
          {items.map((m) => (
            <StarterCard key={m.id} mission={m} />
          ))}
        </Card>
      ) : (
        <Skeleton className="h-[150px] rounded-xl" />
      )}
    </section>
  );
}

/** This week's missions from `/wallet/missions`, with their progress. `feature` gates them behind a level. */
export function WeeklyMissionList({ title = copy.questsWeek, feature, className }: { title?: string; feature?: FeatureId; className?: string }) {
  const id = useId();
  const data = useMissions().data;
  const weekly = data?.weekly ?? [];
  const done = weekly.filter((m) => m.progress >= m.target).length;
  const viewed = useRef(false);

  useEffect(() => {
    if (!data || viewed.current || weekly.length === 0) return;
    viewed.current = true;
    track("quest_list_viewed", { count: weekly.length });
  }, [data, weekly.length]);

  if (data && weekly.length === 0 && !feature) return null;

  const list = data ? (
    <Card className="overflow-hidden">
      {weekly.map((m, i) => (
        <WeeklyCard key={`${m.title}-${i}`} mission={m} />
      ))}
    </Card>
  ) : (
    <Skeleton className="h-[150px] rounded-xl" />
  );

  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-2.5", className)}>
      <SectionHeading
        id={id}
        title={title}
        meta={data && weekly.length > 0 ? <span className="ms-auto text-xs text-muted-foreground">{copy.doneOf(done, weekly.length)}</span> : undefined}
      />
      {feature ? (
        <LockedFeatureGate feature={feature} variant="row" title={copy.weeklyQuests} className="rounded-xl border border-dashed border-line-strong">
          {list}
        </LockedFeatureGate>
      ) : (
        list
      )}
    </section>
  );
}

/**
 * Home's one line about missions: starter missions' "N of M done" and the next
 * open one, linking to /quests. All done → a soft-lime check.
 */
export function QuestsTile({ className }: { className?: string }) {
  const data = useMissions().data;
  if (!data) return <Skeleton className={cn("h-[94px] min-w-0 rounded-xl", className)} />;

  const items = data.starter.items;
  const done = items.filter((m) => m.done).length;
  const next = items.find((m) => !m.done);
  const allDone = items.length > 0 && !next;
  const caption = next ? next.title : items.length ? copy.allDoneMissions : copy.noMissions;
  const label = next
    ? `${copy.questsTitle}، ${copy.doneOf(done, items.length)}. ${copy.next}: ${copy.questAria(next.title, 0, 1, false)}`
    : `${copy.questsTitle}، ${caption}`;

  return (
    <Link
      href="/quests"
      aria-label={label}
      className={cn(
        homeTile,
        "group border-line bg-surface outline-none transition-[transform,background-color] duration-200 ease-spring hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-[0.98]",
        className,
      )}
    >
      <span aria-hidden="true" className="flex items-center gap-2">
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-sm", allDone ? "bg-primary-soft text-primary" : "bg-surface-3 text-foreground")}>
          {allDone ? <Check className="size-4" strokeWidth={2.6} /> : <ListChecks className="size-4" strokeWidth={2.2} />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{copy.questsTitle}</span>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground max-[359px]:hidden transition-transform duration-200 ease-spring group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 rtl:rotate-180" />
      </span>
      <span aria-hidden="true" className="truncate text-xs text-muted-foreground">
        {caption}
      </span>
      <span aria-hidden="true" className="flex items-center gap-2">
        <XpTrack pct={items.length ? done / items.length : 0} className="flex-1" fillClassName={allDone ? "bg-primary" : undefined} />
        <span className="shrink-0 font-display text-[13px] leading-none font-bold">
          {formatNumber(done)}
          <span className="text-muted-foreground">/{formatNumber(items.length)}</span>
        </span>
      </span>
    </Link>
  );
}

/** A quest just finished: short, soft-lime check (it's a win), what it paid. */
export function QuestToast({ title, reward, onDismiss }: { title: string; reward?: { xp: number; coins: number }; onDismiss: () => void }) {
  return (
    <CelebrationToast
      tone="win"
      icon={<Check className="size-5" strokeWidth={2.6} />}
      eyebrow={copy.questDoneEyebrow}
      title={title}
      detail={reward ? copy.questReward(reward.xp, reward.coins) : undefined}
      onDismiss={onDismiss}
      dismissLabel={copy.skip}
    />
  );
}
