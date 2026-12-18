"use client";

import { PageLoader } from "./page-loader";
import { AppShell } from "@/components/footon/app-shell";
import { LeaderboardBoard } from "@/components/footon/leaderboard-board";
import { useLeaderboard, useStanding } from "@/lib/leaderboard/api";

/** The leaderboard on the backend: your division table, your place among every player and your friends' leagues. */
export function LeaderboardLive() {
  const { data, isError } = useLeaderboard();
  const standing = useStanding();
  if (isError)
    return (
      <AppShell>
        <p className="text-center text-sm text-muted-foreground">الان نمی‌تونیم جدول را بیاریم. چند لحظهٔ دیگه دوباره بیا.</p>
      </AppShell>
    );
  if (!data)
    return (
      <AppShell>
        <PageLoader />
      </AppShell>
    );
  return <LeaderboardBoard division={data.division} need={data.need} leagues={data.leagues} standing={standing.data ?? (standing.isError ? undefined : "loading")} />;
}
