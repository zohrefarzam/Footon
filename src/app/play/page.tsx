import { redirect } from "next/navigation";

import { AppShell } from "@/components/footon/app-shell";
import { LiveMatch } from "@/components/footon/live-match";
import { challenges, chat, league, liveQuestion, matches } from "@/lib/mock-data";

/** Your league's live match: Predict first, then chat and the match facts. Mock only; the backend plays each live challenge on its own page. */
export default function PlayPage() {
  if (process.env.NEXT_PUBLIC_GAMIFICATION_API) redirect("/challenges");
  const m = matches.find((x) => x.status === "live" && x.league)!;
  const pool = challenges.find((c) => c.matchId === m.id);

  return (
    <AppShell dock={false} className="gap-0 pt-0">
      <LiveMatch
        match={m}
        league={{
          name: league.name,
          standings: league.standings,
          question: liveQuestion,
          chat,
          pool: pool && { entry: pool.entry, players: pool.members.length },
        }}
      />
    </AppShell>
  );
}
