"use client";

/**
 * A player's slip and the crowd poll for one match, from the predictions
 * service (`/matches/{id}/slip`, `/matches/{id}/crowd`). The backend's markets
 * line up one-to-one with the UI's prediction types; picks use the UI's own
 * strings ("2-1", "1" / "X" / "2", "Over 2.5", "Yes").
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { UtcString } from "@/lib/utc";

import { getJson } from "@/lib/api/get";
import { dateKey } from "@/lib/football/fixtures";
import { ApiError } from "@/lib/gamification/api/client";
import { newIdempotencyKey } from "@/lib/gamification/outbox";
import type { Prediction, PredictionType } from "@/lib/predictions";

const n = z.coerce.number();

const MARKET: Record<string, PredictionType> = {
  Score: "score",
  Result: "result",
  Goals: "goals",
  Corners: "corners",
  Yellows: "yellows",
  Red: "red",
  Penalty: "penalty",
};
export const MARKET_OF = Object.fromEntries(Object.entries(MARKET).map(([k, v]) => [v, k]));

/** The server's picks (slip or challenge) as the builder's predictions; unknown markets drop out. */
export const toPicks = (
  picks: readonly { market: string; pick: string; stake?: number | null; result?: string | null; multiplier?: number | null; points?: number | null }[],
): Prediction[] =>
  picks.flatMap((p) => {
    const type = MARKET[p.market];
    if (!type) return [];
    return [
      {
        id: p.market,
        type,
        pick: p.pick,
        stake: p.stake ?? 0,
        ...(p.result === "Won" ? { result: "right" as const } : p.result === "Lost" ? { result: "wrong" as const } : {}),
        ...(p.multiplier != null ? { multiplier: p.multiplier } : {}),
        ...(p.points != null ? { points: p.points } : {}),
      },
    ];
  });

const Slip = z.object({
  editable: z.boolean(),
  picks: z.array(z.object({ market: z.string(), pick: z.string(), stake: n, result: z.string() })),
});

export const Crowd = z.object({
  home: n,
  draw: n,
  away: n,
  votes: n,
  topScore: z.array(n).nullish(),
  myPick: z.string().nullish(),
});
export type Crowd = z.infer<typeof Crowd>;

export type SlipData = { editable: boolean; picks: Prediction[] };

const toPredictions = (s: z.infer<typeof Slip>): SlipData => ({
  editable: s.editable,
  picks: toPicks(s.picks),
});

const slipKey = (id: string) => ["slip", id] as const;

export const useSlip = (matchId: string) =>
  useQuery({
    queryKey: slipKey(matchId),
    queryFn: async () => toPredictions(await getJson(`predictions/matches/${matchId}/slip`, Slip)),
  });

/** Saves the whole slip (it replaces the old one). Resolves true when the server has it. */
export function useSaveSlip(matchId: string) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (items: Prediction[]) => {
      const res = await fetch(`/api/predictions/matches/${matchId}/slip`, {
        method: "PUT",
        headers: { "content-type": "application/json", "idempotency-key": newIdempotencyKey(`slip_${matchId}`) },
        body: JSON.stringify({ picks: items.map((p) => ({ market: MARKET_OF[p.type], pick: p.pick, stake: p.stake })) }),
      });
      if (!res.ok) throw new ApiError(res.status === 401 ? "unauthorized" : "server", `HTTP ${res.status}`);
      return toPredictions(Slip.parse(await res.json()));
    },
    onSuccess: (data) => qc.setQueryData(slipKey(matchId), data),
  });
  return (items: Prediction[]) => m.mutateAsync(items).then(() => true, () => false);
}

/** Matches where you have your own open slip (picks, not yet settled). */
export function useSoloMatchIds(enabled = true) {
  const { data } = useMyPredictions(enabled);
  return new Set(data?.items.filter((i) => i.picks.length > 0 && i.match.status !== "Finished").map((i) => i.match.id));
}

/** Empties your slip on a match (the PUT replaces it), so a challenge can take the match. Resolves true when the server did it. */
export function useClearSlip() {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (matchId: string) => {
      const res = await fetch(`/api/predictions/matches/${matchId}/slip`, {
        method: "PUT",
        headers: { "content-type": "application/json", "idempotency-key": newIdempotencyKey(`slip_${matchId}`) },
        body: JSON.stringify({ picks: [] }),
      });
      if (!res.ok) throw new ApiError(res.status === 401 ? "unauthorized" : "server", `HTTP ${res.status}`);
      return matchId;
    },
    onSuccess: (id) => Promise.all([qc.invalidateQueries({ queryKey: slipKey(id) }), qc.invalidateQueries({ queryKey: ["predictions", "me"] })]),
  });
  return (matchId: string) => m.mutateAsync(matchId).then(() => true, () => false);
}

export const useCrowd = (matchId: string) => useQuery({ queryKey: ["crowd", matchId], queryFn: () => getJson(`predictions/matches/${matchId}/crowd`, Crowd) });

const PICK = { home: "Home", draw: "Draw", away: "Away" } as const;
type CrowdPick = keyof typeof PICK;

/** The poll with your vote added: shares back to counts, +1 on your pick, shares again. Only until the server answers. */
export function withVote(c: Crowd, pick: CrowdPick): Crowd {
  const count = (k: CrowdPick) => Math.round((c[k] * c.votes) / 100) + (k === pick ? 1 : 0);
  const votes = c.votes + 1;
  return { ...c, votes, home: Math.round((count("home") * 100) / votes), draw: Math.round((count("draw") * 100) / votes), away: Math.round((count("away") * 100) / votes), myPick: PICK[pick] };
}

/**
 * Votes in the crowd poll. The vote lands in the query cache at once (so it survives a refetch or
 * the Predict tab remounting), and rolls back if the server refuses it. Resolves true when it stuck.
 */
export function useVote(matchId: string) {
  const qc = useQueryClient();
  const key = ["crowd", matchId];
  return async (pick: CrowdPick) => {
    await qc.cancelQueries({ queryKey: key });
    const before = qc.getQueryData<Crowd>(key);
    if (before) qc.setQueryData<Crowd>(key, withVote(before, pick));
    try {
      const res = await fetch(`/api/predictions/matches/${matchId}/crowd`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pick: PICK[pick] }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return true;
    } catch {
      qc.setQueryData(key, before);
      return false;
    } finally {
      void qc.invalidateQueries({ queryKey: key });
    }
  };
}

const TEAM = z.object({ id: n, name: z.string(), logo: z.string().nullish() });
const MyPredictions = z.object({
  summary: z.object({ openPicks: n, staked: n, couldWin: n }),
  items: z.array(
    z.object({
      id: z.string(),
      status: z.string(),
      match: z.object({ id: z.string(), homeTeam: TEAM, awayTeam: TEAM, kickoffUtc: UtcString, status: z.string(), homeGoals: n.nullish(), awayGoals: n.nullish() }),
      picks: z.array(z.object({ market: z.string(), pick: z.string(), stake: n, potentialWin: n, result: z.string() })),
    }),
  ),
});
export type MyPredictionsData = z.infer<typeof MyPredictions>;

export const useMyPredictions = (enabled = true) => useQuery({ queryKey: ["predictions", "me"], queryFn: () => getJson("predictions/predictions/me", MyPredictions), enabled });

/** A prediction row's picks as the UI's `Prediction`s, with the server's own win figure. */
export const picksOf = (item: MyPredictionsData["items"][number]): Prediction[] =>
  item.picks.flatMap((p) => {
    const type = MARKET[p.market];
    return type ? [{ id: `${item.id}-${p.market}`, type, pick: p.pick, stake: p.stake, win: p.potentialWin, ...(p.result === "Won" ? { result: "right" as const } : p.result === "Lost" ? { result: "wrong" as const } : {}) }] : [];
  });

const OpenMatches = z.array(
  z.object({ id: z.string(), homeTeam: TEAM, awayTeam: TEAM, kickoffUtc: UtcString, status: z.string(), boost: n.nullish() }),
);

const Markets = z.object({
  open: z.boolean(),
  boost: n,
  markets: z.array(z.object({ market: z.string(), options: z.array(z.object({ pick: z.string(), multiplier: n, points: n })) })),
});
/** One priced pick: `multiplier` × stake is the coins it pays, `points` the XP a right call earns. */
export type MarketOption = { pick: string; multiplier: number; points: number };
export type MatchMarkets = { open: boolean; boost: number; options: Partial<Record<PredictionType, MarketOption[]>> };

/** A match's priced markets (`/matches/{id}/markets`), keyed by the UI's prediction types; markets the UI doesn't know are dropped. */
export const useMarkets = (matchId: string) =>
  useQuery({
    queryKey: ["predictions", "markets", matchId],
    staleTime: 60_000,
    queryFn: async (): Promise<MatchMarkets> => {
      const r = await getJson(`predictions/matches/${matchId}/markets`, Markets);
      return { open: r.open, boost: r.boost, options: Object.fromEntries(r.markets.flatMap((m) => (MARKET[m.market] ? [[MARKET[m.market], m.options]] : []))) };
    },
  });

/** Hot matches: today's open matches with a boost, biggest boost first, then soonest kickoff. */
export function useBigMatches(today: string | null) {
  return useQuery({
    queryKey: ["predictions", "big", today],
    enabled: !!today,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      // `boosted=true`: the server sends only boosted matches (the full open list is large); the filter stays as a guard
      const open = await getJson("predictions/matches/open?boosted=true", OpenMatches);
      return open.filter((m) => m.boost! > 1 && dateKey(new Date(m.kickoffUtc)) === today).toSorted((a, b) => b.boost! - a.boost! || a.kickoffUtc.localeCompare(b.kickoffUtc));
    },
  });
}
