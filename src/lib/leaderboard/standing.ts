/**
 * Your place among every player (leaderboard service, `GET /users/{userId}/standing`).
 * Points only: coins never move a rank. The division half of the answer is
 * left out: the leaderboard already reads it from `/divisions/me`.
 */
import { z } from "zod";

const n = z.coerce.number();

export const StandingSchema = z.object({
  userId: z.string(),
  globalRank: n.nullish(),
  points: n,
  exactScores: n,
  right: n,
  calls: n,
  movement: n,
});

export type Standing = {
  /** Place among all players; missing until you have a settled call. */
  rank?: number;
  points: number;
  exactScores: number;
  right: number;
  calls: number;
  /** Places moved since the last update: up is positive. */
  movement: number;
  /** Share of calls right, 0–100, rounded; undefined with no calls. */
  hitRate?: number;
};

export function toStanding(s: z.infer<typeof StandingSchema>): Standing {
  return {
    ...(s.globalRank && s.globalRank > 0 ? { rank: s.globalRank } : {}),
    points: s.points,
    exactScores: s.exactScores,
    right: s.right,
    calls: s.calls,
    movement: s.movement,
    ...(s.calls > 0 ? { hitRate: Math.round((s.right / s.calls) * 100) } : {}),
  };
}
