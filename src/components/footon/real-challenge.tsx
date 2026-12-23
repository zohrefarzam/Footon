"use client";

import { PageLoader } from "./page-loader";
import { useSyncExternalStore } from "react";

import { AppShell } from "@/components/footon/app-shell";
import { BackButton } from "@/components/footon/back-button";
import { ChallengeGate } from "@/components/footon/challenge-gate";
import { ChallengeInvite } from "@/components/footon/challenge-invite";
import { LeagueChat } from "@/components/footon/league-chat";
import { ChatLiveQuestion, useChatLiveKey } from "@/components/footon/real-live-question";
import { useLiveSocket } from "@/lib/realtime/use-live-socket";
import { MatchCentre, type MatchSection } from "@/components/footon/match-centre";
import { CompactScore, MatchScoreboard } from "@/components/footon/match-scoreboard";
import { RealPredict, RealPreMatch } from "@/components/footon/real-match";
import { Standings } from "@/components/footon/standings";
import { Card } from "@/components/ui/card";
import { dateKey } from "@/lib/football/fixtures";
import { useProgress } from "@/lib/gamification/queries";
import { linkOf, myPicks, toChallenge, useChallengeDetail, useChallengeMessages, useJoinChallenge, useSendMessage } from "@/lib/slips/challenges";
import { prematchChat } from "@/lib/mock-data";
import type { Card as ChallengeCard } from "@/lib/slips/challenges";
import { formatNumber, matchup } from "@/lib/format";
import { CHALLENGE_POINTS, challengePot } from "@/lib/economy";

const noop = () => () => {};

/**
 * The thread on the backend's messages (yours on the end side, in soft-lime) with the match's live question
 * pinned at its end while the match is on. The live hub pushes both: a new message or question shows at once.
 */
function RealChat({ card, closes, live, kickoffAt }: { card: ChallengeCard; closes: string; live: boolean; kickoffAt: string }) {
  useLiveSocket(card.match.id, card.id);
  const pinnedKey = useChatLiveKey(card.match.id, live);
  const messages = useChallengeMessages(card.id);
  const send = useSendMessage(card.id);
  const me = useProgress().data?.userId;
  const members = card.members.map((p) => ({ name: p.name, initial: p.initial, you: p.userId === me }));
  const thread = (messages.data ?? []).map((m) => ({ from: m.user.name, initial: m.user.initial, text: m.text, you: m.user.userId === me }));
  return (
    <LeagueChat
      chat={{ messages: thread, questions: [], reactions: prematchChat.reactions }}
      members={members}
      closes={closes}
      onSend={send}
      pinned={<ChatLiveQuestion matchId={card.match.id} kickoffAt={kickoffAt} live={live} />}
      pinnedKey={pinnedKey}
    />
  );
}

/** One challenge on backend data: Predict (join first if invited) • Chat (once you're in) • League (table, invite link). */
export function RealChallenge({ id }: { id: string }) {
  const today = useSyncExternalStore(noop, () => dateKey(new Date()), () => null);
  const { data, isError } = useChallengeDetail(id);
  const join = useJoinChallenge();
  const balance = useProgress().data?.coins.free ?? 0;

  if (isError)
    return (
      <AppShell dock={false}>
        <BackButton href="/challenges" direct />
        <p className="text-center text-sm text-muted-foreground">این چالش را پیدا نکردیم یا الان نمی‌تونیم بیاریمش.</p>
      </AppShell>
    );
  if (!data || !today)
    return (
      <AppShell dock={false}>
        <PageLoader />
      </AppShell>
    );

  const c = toChallenge(data.card, today);
  const m = c.match;
  const inLeague = c.status === "joined" || c.status === "finished";
  const hasPicks = myPicks(data).length > 0;
  const expired = c.status === "expired";
  const ended = expired || c.status === "finished" || m.status === "finished";
  // one winner takes the whole pot (no burn); an invite shows the pot as it would be with you in
  const pot = data.payout?.winnerTakes ?? data.card.pot ?? challengePot(c.entry, c.members.length);
  const pool = `برنده ${formatNumber(c.status === "invited" ? pot + c.entry : pot)} سکه را می‌بره`;

  const predict = <RealPredict m={m} challenge={{ id: c.id, league: c.name }} />;
  const predictTab =
    c.status === "invited" && c.from ? (
      <ChallengeGate
        league={c.name}
        from={c.from}
        entry={c.entry}
        players={c.members.length}
        rules={c.rules}
        picksFree
        kickoff={m.kickoff}
        pool={pool}
        balance={balance}
        onAccept={() => join(c.id)}
      >
        {predict}
      </ChallengeGate>
    ) : (
      predict
    );

  const table = data.standings.map((s) => ({ name: s.name, initial: s.initial, points: s.score, right: s.right, calls: s.calls, rank: s.rank, you: s.you }));
  const league = (
    <>
      {c.status === "joined" && (
        <ChallengeInvite name={c.name} link={linkOf(data.card)} code={data.card.inviteCode ?? ""} match={`${matchup(m.home.name, m.away.name)} • ${m.kickoff}`} />
      )}
      {expired && (
        <p className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-sm text-muted-foreground">این چالش بسته شد. چیزی ازت کم نشد.</p>
      )}
      {table.length > 0 ? (
        <Standings rows={table} caption={`جدول ${c.name}`} />
      ) : expired ? null : (
        <Card className="overflow-hidden">
          <p className="px-4 py-3 text-sm text-muted-foreground">
            {ended ? "این چالش تموم شد و جدولی براش ثبت نشد." : `جدول با شروع بازی راه می‌افته. تا حالا ${formatNumber(c.members.length)} نفر عضو شدن.`}
          </p>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">
        ورودی نفری {formatNumber(c.entry)} • {pool}. پیش‌بینی‌ها سکه نمی‌خوان: هر پیش‌بینی درست {formatNumber(CHALLENGE_POINTS.perMultiplier)} برابر ضریبش امتیاز داره، هر جواب درست زنده {formatNumber(CHALLENGE_POINTS.liveRight)} و هر جواب زنده {formatNumber(CHALLENGE_POINTS.liveAnswer)}. تساوی نداریم، فقط یه برنده.
      </p>
    </>
  );

  // a finished or closed challenge with nothing to read back skips the Predict tab and opens on the table
  // until kickoff, the league tab is the challenge's control room (invite link, who's in): it comes first and opens first
  const managing = c.status === "joined" && m.status === "upcoming";
  const leagueSection: MatchSection = { value: "league", label: managing ? "مدیریت چالش" : "لیگ", content: league };
  const predictSection: MatchSection = { value: "predict", label: "پیش‌بینی", content: predictTab };
  const chatSection: MatchSection | null = inLeague
    ? { value: "chat", label: "چت", content: <RealChat card={data.card} closes={m.status === "upcoming" ? "شروع بازی" : "دقیقهٔ ۹۰"} live={m.status === "live"} kickoffAt={m.kickoffAt ?? data.card.match.kickoffUtc} /> }
    : null;
  const previewSection: MatchSection = { value: "preview", label: "پیش از بازی", content: <RealPreMatch id={m.id} today={today} /> };
  const sections: MatchSection[] = ended
    ? [leagueSection, ...(!expired && hasPicks ? [predictSection] : []), ...(chatSection ? [chatSection] : []), previewSection]
    : [
        ...(managing ? [leagueSection] : []),
        predictSection,
        ...(chatSection ? [chatSection] : []),
        ...(managing ? [] : [leagueSection]),
        previewSection,
      ];

  return (
    <AppShell dock={false} className="gap-0 pt-0">
      <MatchCentre
        back={<BackButton href="/challenges" direct />}
        title={c.name}
        compactScore={<CompactScore match={m} />}
        scoreboard={<MatchScoreboard match={m} />}
        sections={sections}
      />
    </AppShell>
  );
}
