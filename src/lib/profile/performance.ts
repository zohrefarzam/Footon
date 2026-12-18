/**
 * Your prediction record (predictions service `GET /users/{userId}/performance`):
 * the schema, its mapping to UI types, and when Home may show the recap sheet.
 * Pure: no React, so it is testable and usable from server code.
 */
import { z } from "zod";

import type { Outcome } from "@/components/footon/form-bars";
import { PREDICTION_LABELS, PREDICTION_TYPES, type PredictionType } from "@/lib/predictions";
import { faTeamName } from "@/lib/team-names";
import { UtcString } from "@/lib/utc";

/** The service sends int64/doubles as numbers or strings. */
const n = z.coerce.number();

export const PerformanceSchema = z.object({
  won: n,
  lost: n,
  void: n,
  right: n,
  calls: n,
  pctRight: n,
  exactScores: n,
  markets: z.array(z.object({ market: z.string(), right: n, calls: n, pctRight: n })),
  avgWinningMultiplier: n,
  bestSlipPoints: n,
  live: z.object({ answered: n, right: n }),
  form: z.object({
    pctRight: n,
    won: n,
    lost: n,
    void: n,
    items: z.array(
      z.object({ matchId: z.string(), homeTeam: z.string(), awayTeam: z.string(), kickoffUtc: UtcString, result: z.string(), points: n, right: n, calls: n }),
    ),
  }),
  coins: z.object({ staked: n, payout: n, net: n, roiPct: n }).nullish(),
});

export type MarketStat = { type: PredictionType | null; label: string; right: number; calls: number; pctRight: number };
export type FormMatch = { id: string; home: string; away: string; kickoffUtc: string; result: Outcome; points: number; right: number; calls: number };

export type Performance = {
  won: number;
  lost: number;
  voids: number;
  right: number;
  calls: number;
  /** 0–100, from the server. Never worked out here. */
  pctRight: number;
  exactScores: number;
  /** Markets you have called at least once, best rate first. */
  markets: MarketStat[];
  avgWinningMultiplier: number;
  bestSlipPoints: number;
  live: { answered: number; right: number };
  /** Recent matches, newest first. */
  form: { pctRight: number; won: number; lost: number; voids: number; matches: FormMatch[] };
  /** Null when the server has no coin record for you. */
  coins: { staked: number; payout: number; net: number; roiPct: number } | null;
};

export const outcomeOf = (r: string): Outcome => (/won|right|win/i.test(r) ? "W" : /lost|wrong|loss/i.test(r) ? "L" : "V");

const typeOf = (market: string): PredictionType | null => {
  const t = market.toLowerCase() as PredictionType;
  return PREDICTION_TYPES.includes(t) ? t : null;
};

export function toPerformance(p: z.infer<typeof PerformanceSchema>): Performance {
  return {
    won: p.won,
    lost: p.lost,
    voids: p.void,
    right: p.right,
    calls: p.calls,
    pctRight: p.pctRight,
    exactScores: p.exactScores,
    markets: p.markets
      .filter((m) => m.calls > 0)
      .map((m) => {
        const type = typeOf(m.market);
        return { type, label: type ? PREDICTION_LABELS[type] : m.market, right: m.right, calls: m.calls, pctRight: m.pctRight };
      })
      .toSorted((a, b) => b.pctRight - a.pctRight || b.calls - a.calls),
    avgWinningMultiplier: p.avgWinningMultiplier,
    bestSlipPoints: p.bestSlipPoints,
    live: p.live,
    form: {
      pctRight: p.form.pctRight,
      won: p.form.won,
      lost: p.form.lost,
      voids: p.form.void,
      matches: p.form.items
        .map((i) => ({
          id: i.matchId,
          home: faTeamName(i.homeTeam),
          away: faTeamName(i.awayTeam),
          kickoffUtc: i.kickoffUtc,
          result: outcomeOf(i.result),
          points: i.points,
          right: i.right,
          calls: i.calls,
        }))
        .toSorted((a, b) => b.kickoffUtc.localeCompare(a.kickoffUtc)),
    },
    coins: p.coins ?? null,
  };
}

/** Fewest calls on a market before the recap calls it your strongest. */
export const STRONG_MARKET_MIN_CALLS = 3;

/** Your best market worth mentioning, if any. */
export const strongestMarket = (p: Performance) => p.markets.find((m) => m.calls >= STRONG_MARKET_MIN_CALLS && m.pctRight > 0);

/** Away at least this long (tab hidden) counts as coming back to the app. */
export const RECAP_AWAY_MS = 30 * 60_000;
