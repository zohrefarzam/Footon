"use client";

import { PageLoader } from "./page-loader";
import { useCallback, useSyncExternalStore } from "react";

import { AppShell } from "@/components/footon/app-shell";
import { BackButton } from "@/components/footon/back-button";
import { MatchCentre, type MatchSection } from "@/components/footon/match-centre";
import { MatchFacts } from "@/components/footon/match-facts";
import { MatchLineups } from "@/components/footon/match-lineups";
import { MatchInfo, TeamForm } from "@/components/footon/match-preview";
import { CompactScore, MatchScoreboard } from "@/components/footon/match-scoreboard";
import { RealLiveQuestion } from "@/components/footon/real-live-question";
import { ChallengeCta } from "@/components/footon/challenge-cta";
import { PredictionBuilder } from "@/components/footon/prediction-builder";
import { MatchStats } from "@/components/footon/match-stats";
import { HeadToHead, MatchTable } from "@/components/footon/match-table";
import { Skeleton } from "@/components/ui/skeleton";
import { dateKey } from "@/lib/football/fixtures";
import { toMatchPage } from "@/lib/football/match";
import { useMatchBundle } from "@/lib/football/queries";
import { useProgress } from "@/lib/gamification/queries";
import Link from "next/link";
import { myPicks, useChallengeDetail, useChallengeTakesMatch, useMyChallengeOn, useSaveChallengePicks } from "@/lib/slips/challenges";
import { useMarkets, useSaveSlip, useSlip } from "@/lib/slips/api";
import type { Match } from "@/lib/mock-data";

const noop = () => () => {};

/** True from kickoff on, by the clock: the backend's status can trail kickoff by a few minutes. */
function useKickedOff(kickoffAt?: string) {
  const at = kickoffAt ? Date.parse(kickoffAt) : Number.NaN;
  const subscribe = useCallback(
    (cb: () => void) => {
      const left = at - Date.now();
      if (!(left > 0)) return () => {};
      const t = setTimeout(cb, Math.min(left + 500, 2 ** 31 - 1));
      return () => clearTimeout(t);
    },
    [at],
  );
  return useSyncExternalStore(subscribe, () => Date.now() >= at, () => false);
}

/**
 * Your slip for one match. The slip loads first, so the builder starts from what you saved.
 * Before kickoff: the builder. From kickoff: the live questions (each open until its own
 * minute) come first, and the pre-match slip reads back locked.
 */
export function RealPredict({ m, challenge }: { m: Match; challenge?: { id: string; league: string } }) {
  const inChallenge = !!challenge;
  const solo = useSlip(m.id);
  const saveSolo = useSaveSlip(m.id);
  // in a challenge the picks are coin-free and live on the challenge (`PUT /challenges/{id}/picks`), read back from your table row
  const detail = useChallengeDetail(challenge?.id ?? "");
  const savePicks = useSaveChallengePicks(challenge?.id ?? "");
  const slip = inChallenge ? { isPending: detail.isPending, data: detail.data && { editable: true, picks: myPicks(detail.data) } } : solo;
  const save = inChallenge ? savePicks : saveSolo;
  const markets = useMarkets(m.id);
  const big = (markets.data?.boost ?? 1) > 1;
  const balance = useProgress().data?.coins.free ?? 0;
  const kickedOff = useKickedOff(m.kickoffAt);
  // you made a challenge on this match: your calls go there, not in a separate slip (on the challenge's own page they go right here)
  const own = useMyChallengeOn(m.id);
  const mine = inChallenge ? undefined : own.challenge;
  const takesMatch = useChallengeTakesMatch();
  // the screen can be stale: ask the server again at the moment of locking in
  const lockIn = async (items: Parameters<typeof save>[0]) => (inChallenge || !(await takesMatch(m.id)) ? save(items) : false);

  const before = m.status === "upcoming" && !kickedOff;
  const inPlay = m.status === "live" || (m.status === "upcoming" && kickedOff);
  if ((slip.isPending || markets.isPending || (own.pending && !inChallenge)) && before) return <PageLoader />;
  const open = before && (slip.data?.editable ?? true) && (markets.data?.open ?? true);
  return (
    <>
      {inPlay && m.kickoffAt && (
        <section aria-labelledby={`live-q-${m.id}`} className="flex flex-col gap-2.5">
          <h2 id={`live-q-${m.id}`} className="text-[13px] font-medium text-muted-foreground">
            سؤال‌های زنده • هر کدوم تا وقت خودش بازه
          </h2>
          <RealLiveQuestion matchId={m.id} kickoffAt={m.kickoffAt} />
        </section>
      )}
      {mine && before && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-4 text-sm text-muted-foreground">
          روی این بازی چالش «{mine.name}» رو ساختی، پس پیش‌بینی جدا نمیشه.{" "}
          <Link href={`/challenges/${mine.id}`} className="font-semibold text-foreground underline underline-offset-4">
            پیش‌بینی‌هات رو تو چالش ثبت کن
          </Link>
        </p>
      )}
      {!(mine && before) && (open || (slip.data?.picks.length ?? 0) > 0) && (
        <PredictionBuilder
          key={open ? "open" : "locked"}
          match={{ id: m.id, status: open ? "upcoming" : inPlay ? "live" : "finished", kickoff: m.kickoff, kickoffAt: m.kickoffAt, home: m.home.name, away: m.away.name, boost: big }}
          teams={{ home: m.home, away: m.away }}
          initial={slip.data?.picks}
          balance={balance}
          onLock={lockIn}
          markets={markets.data}
          challenge={challenge && { league: challenge.league }}
        />
      )}
      {before && !mine && !inChallenge && <ChallengeCta matchId={m.id} />}
    </>
  );
}

function PreMatch({ m }: { m: Match }) {
  return (
    <>
      {m.preview?.venue.name && <MatchInfo match={m} preview={m.preview} />}
      {m.h2h && <HeadToHead h2h={m.h2h} home={m.home} away={m.away} />}
      {m.preview && (m.preview.form.home.length > 0 || m.preview.form.away.length > 0) && <TeamForm home={m.home} away={m.away} form={m.preview.form} />}
    </>
  );
}

/** The pre-match tab on its own (a challenge's page): fetches the match's bundle itself. */
export function RealPreMatch({ id, today }: { id: string; today: string }) {
  const { data, isError } = useMatchBundle(id);
  if (isError) return <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted-foreground">الان نمی‌تونیم اطلاعات بازی را بیاریم.</p>;
  if (!data) return <Skeleton className="h-48 w-full rounded-2xl" />;
  const m = toMatchPage(data, today);
  if (!m.preview && !m.h2h) return <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted-foreground">اطلاعات بازی نزدیک شروع اینجا میاد.</p>;
  return <PreMatch m={m} />;
}

/** A match on backend data: scoreboard and the sections the backend can fill (facts, stats, line-ups, table, head to head, form). Predict is your slip. */
export function RealMatch({ id }: { id: string }) {
  const today = useSyncExternalStore(noop, () => dateKey(new Date()), () => null);
  const { data, isError } = useMatchBundle(id);
  const hasPicks = (useSlip(id).data?.picks.length ?? 0) > 0;

  if (isError)
    return (
      <AppShell dock={false}>
        <BackButton />
        <p className="text-center text-sm text-muted-foreground">این بازی را پیدا نکردیم یا الان نمی‌تونیم بیاریمش.</p>
      </AppShell>
    );
  if (!data || !today)
    return (
      <AppShell dock={false}>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </AppShell>
    );

  const m = toMatchPage(data, today);
  const sections: MatchSection[] = [
    // a finished match with no picks of yours has nothing to predict or read back
    ...(m.status !== "finished" || hasPicks ? [{ value: "predict", label: "پیش‌بینی", content: <RealPredict m={m} /> }] : []),
    ...(m.events?.length
      ? [{ value: "facts", label: "رویدادها", content: <MatchFacts events={m.events ?? []} minute={m.minute ?? 90} home={m.home.name} away={m.away.name} finished={m.status === "finished"} /> }]
      : []),
    ...(m.stats ? [{ value: "stats", label: "آمار", content: <MatchStats stats={m.stats} home={m.home.name} away={m.away.name} /> }] : []),
    ...(m.lineups ? [{ value: "lineups", label: "ترکیب", content: <MatchLineups home={m.home} away={m.away} lineups={m.lineups} events={m.events} /> }] : []),
    ...(m.preview || m.h2h ? [{ value: "preview", label: "پیش از بازی", content: <PreMatch m={m} /> }] : []),
    ...(m.table?.length ? [{ value: "table", label: "جدول", content: <MatchTable rows={m.table} playing={[m.home.code, m.away.code]} competition={m.competition} /> }] : []),
  ];

  return (
    <AppShell dock={false} className="gap-0 pt-0">
      <MatchCentre back={<BackButton />} title={m.competition} compactScore={<CompactScore match={m} />} scoreboard={<MatchScoreboard match={m} />} sections={sections} />
    </AppShell>
  );
}
