import { challenges, matches, type Challenge, type Match } from "@/lib/mock-data";

export type ChallengeWithMatch = Challenge & { match: Match };

/** Every challenge with its match attached (dropping any whose match is unknown). */
export const challengesWithMatch = (list: Challenge[] = challenges): ChallengeWithMatch[] =>
  list.flatMap((c) => {
    const match = matches.find((m) => m.id === c.matchId);
    return match ? [{ ...c, match }] : [];
  });

/**
 * Your league's live match plays at `/play` in the mock; on the backend every
 * challenge (live included) has its own page, since several can be live at once.
 */
export const challengeHref = (c: ChallengeWithMatch) =>
  !process.env.NEXT_PUBLIC_GAMIFICATION_API && c.status === "joined" && c.match.status === "live" ? "/play" : `/challenges/${c.id}`;

/** When the match kicks off, as a sortable number: the real timestamp, or (mock data) minutes from today's midnight. */
const kickoffKey = (m: Match) => {
  if (m.kickoffAt) return Date.parse(m.kickoffAt);
  const [h, min] = (m.kickoff ?? "0:0").split(":").map(Number);
  return (m.dayOffset ?? 0) * 1440 + (h || 0) * 60 + (min || 0);
};

/** 0 live now • 1 still to come (running or invited) • 2 finished • 3 expired. */
const group = (c: ChallengeWithMatch, now: number) => {
  if (c.status === "expired") return 3;
  if (c.status === "finished" || c.match.status === "finished") return 2;
  if (c.match.status === "live" || (c.status === "joined" && c.match.kickoffAt && Date.parse(c.match.kickoffAt) <= now)) return 0;
  return 1;
};

/**
 * What matters now comes first: live, then what's next (soonest kickoff first), then what's over
 * (finished before expired, most recent first). `now` is passed in so the order is the same on every render.
 */
export const sortChallenges = (list: ChallengeWithMatch[], now: number): ChallengeWithMatch[] =>
  list.toSorted((a, b) => {
    const ga = group(a, now);
    const gb = group(b, now);
    if (ga !== gb) return ga - gb;
    const d = kickoffKey(a.match) - kickoffKey(b.match);
    return ga >= 2 ? -d : d;
  });
