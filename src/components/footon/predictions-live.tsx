"use client";

import { PageLoader } from "./page-loader";
import { useState, useSyncExternalStore } from "react";

import { AppShell } from "@/components/footon/app-shell";
import { PredictionsBoard, type CouponEntry } from "@/components/footon/predictions-board";
import { dateKey } from "@/lib/football/fixtures";
import { toServiceMatch } from "@/lib/slips/match";
import { usePerformance } from "@/lib/profile/api";
import { picksOf, useMyPredictions } from "@/lib/slips/api";
import { useChallenges } from "@/lib/slips/challenges";

const noop = () => () => {};

/** The coupon on the backend's predictions: open picks first, settled ones with their outcome. */
export function PredictionsLive() {
  const today = useSyncExternalStore(noop, () => dateKey(new Date()), () => null);
  const { data, isError } = useMyPredictions();
  const { data: performance } = usePerformance();
  const challenges = useChallenges(today);
  // when the page opened: a slip whose kickoff has passed reads as started (no Edit), even before the backend says Live
  const [now] = useState(() => Date.now());

  if (isError)
    return (
      <AppShell>
        <p className="text-center text-sm text-muted-foreground">الان نمی‌تونیم پیش‌بینی‌هات را بیاریم. چند لحظهٔ دیگه دوباره بیا.</p>
      </AppShell>
    );
  if (!data || !today || (challenges.loading && !challenges.error))
    return (
      <AppShell>
        <PageLoader />
      </AppShell>
    );

  // the challenges you made, one per match: they sit on that match's entry (the picks are the same slip), never beside it
  const made = new Map(challenges.all.filter((c) => c.mine && (c.status === "joined" || c.status === "finished")).map((c) => [c.matchId, c]));
  const ref = (id: string): CouponEntry["challenge"] => {
    const c = made.get(id);
    return c && { id: c.id, name: c.name, players: c.members.length, finished: c.status === "finished" };
  };
  const entries: CouponEntry[] = data.items
    .map((i) => ({ match: toServiceMatch(i.match, today), slip: picksOf(i), settled: i.status !== "Open", started: Date.parse(i.match.kickoffUtc) <= now, challenge: ref(i.match.id) }))
    .filter((e) => e.slip.length > 0 || e.challenge);
  // a challenge with no calls in it yet (nobody has joined, you haven't picked) still belongs on the list while it runs
  const listed = new Set(entries.map((e) => e.match.id));
  for (const c of made.values())
    if (c.status === "joined" && !listed.has(c.matchId))
      entries.push({ match: c.match, slip: [], settled: false, started: Date.parse(c.match.kickoffAt ?? "") <= now, challenge: ref(c.matchId) });
  return (
    <PredictionsBoard
      entries={entries}
      summary={{ picks: data.summary.openPicks, staked: data.summary.staked, couldWin: data.summary.couldWin }}
      performance={performance ?? null}
    />
  );
}
