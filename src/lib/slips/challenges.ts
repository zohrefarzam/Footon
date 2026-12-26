"use client";

/**
 * Friends' challenges from the predictions service (`/challenges`,
 * `/challenges/invites`, `/challenges/{id}/join`), adapted to the `Challenge`
 * the lists already draw. Status is worked out from what the server sends:
 * you're in → joined (finished once settled); not in and the match hasn't
 * started → invited; otherwise expired.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useHubConnected } from "@/lib/realtime/use-live-socket";
import { z } from "zod";
import { UtcString } from "@/lib/utc";

import { getJson } from "@/lib/api/get";
import { responseError } from "@/lib/api/problem";
import { ApiError } from "@/lib/gamification/api/client";
import type { ChallengeWithMatch } from "@/lib/challenges";
import type { Challenge, Invite } from "@/lib/mock-data";
import type { InviteWithMatch } from "@/components/footon/invite-strip";
import { newIdempotencyKey } from "@/lib/gamification/outbox";
import { gamificationKeys } from "@/lib/gamification/queries";
import type { Prediction } from "@/lib/predictions";
import { MARKET_OF, toPicks } from "./api";
import { toServiceMatch } from "./match";

const n = z.coerce.number();
const Person = z.object({ userId: z.string(), name: z.string(), initial: z.string() });

const Card = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  entry: n,
  members: z.array(Person),
  mine: z.boolean(),
  joined: z.boolean(),
  myRank: n.nullish(),
  boost: n.nullish(),
  invitedBy: Person.nullish(),
  inviteCode: z.string().nullish(),
  inviteLink: z.string().nullish(),
  /** Every entry paid in so far; one winner takes all of it. */
  pot: n.nullish(),
  owner: Person.nullish(),
  match: z.object({
    id: z.string(),
    homeTeam: z.object({ name: z.string(), logo: z.string().nullish() }),
    awayTeam: z.object({ name: z.string(), logo: z.string().nullish() }),
    status: z.string(),
    kickoffUtc: UtcString,
    homeGoals: n.nullish(),
    awayGoals: n.nullish(),
  }),
});
export type Card = z.infer<typeof Card>;

const List = z.array(Card);
const Pick = z.object({ market: z.string(), pick: z.string(), multiplier: n.nullish(), result: z.string().nullish(), points: n.nullish() });
const Standing = z.object({
  userId: z.string(),
  name: z.string(),
  initial: z.string(),
  rank: n,
  /** Picks + live points: what the table ranks by. */
  score: n,
  pickPoints: n.nullish(),
  right: n,
  calls: n,
  liveRight: n.nullish(),
  liveAnswers: n.nullish(),
  /** A player's picks (yours always; others' once they lock at kickoff). */
  picks: z.array(Pick).nullish(),
  you: z.boolean(),
});
const Detail = z.object({
  challenge: Card,
  standings: z.array(Standing),
  payout: z.object({ pot: n, winnerTakes: n }).nullish(),
});
type Detail = z.infer<typeof Detail>;
const Invites = z.object({ count: n, items: List });

export function toChallenge(c: Card, today: string): ChallengeWithMatch {
  const match = toServiceMatch(c.match, today, c.boost ?? 0);
  const status: Challenge["status"] = c.joined
    ? c.status === "Settled"
      ? "finished"
      : c.status === "Cancelled"
        ? "expired"
        : "joined"
    : c.status === "Open" && match.status === "upcoming"
      ? "invited"
      : "expired";
  return {
    id: c.id,
    name: c.name,
    matchId: c.match.id,
    entry: c.entry,
    members: c.members.map((p) => p.initial),
    status,
    // challenge picks cost no coins any more: no stake rules to carry
    rules: { stake: "free" },
    ...(c.invitedBy ? { from: { name: c.invitedBy.name, initial: c.invitedBy.initial } } : {}),
    ...(c.mine ? { mine: true } : {}),
    ...(c.myRank && c.myRank > 0 ? { rank: c.myRank } : {}),
    match,
  };
}

export const toInvite = (c: ChallengeWithMatch): InviteWithMatch => {
  const inv: Invite = { id: c.id, from: c.from?.name ?? "", initial: c.from?.initial ?? "", league: c.name, entry: c.entry, members: c.members, matchId: c.matchId, rules: c.rules };
  return { ...inv, match: c.match };
};

const listQuery = { queryKey: ["challenges", "list"], queryFn: () => getJson("predictions/challenges", List) } as const;

/** The challenge you made on this match that's still running (one match is either your own slip or a challenge, never both). */
export const myOpenChallengeOn = (cards: readonly Card[], matchId: string) => cards.find((c) => c.mine && c.joined && c.status === "Open" && c.match.id === matchId);

/** Your running challenge on a match, from the list already in the cache. `pending` until the list has loaded. */
export function useMyChallengeOn(matchId: string) {
  const list = useQuery(listQuery);
  return { challenge: list.data ? myOpenChallengeOn(list.data, matchId) : undefined, pending: list.isPending };
}

/**
 * Asks the server (not the cache) whether you have a running challenge on a match, right before a solo slip
 * is saved, so a stale cache or another tab can't slip a second prediction past the screen. Resolves
 * `true` when the match is taken, and also when the answer can't be had: unsure means don't save.
 */
export function useChallengeTakesMatch() {
  const qc = useQueryClient();
  return (matchId: string) =>
    qc.fetchQuery({ ...listQuery, staleTime: 0 }).then(
      (cards) => !!myOpenChallengeOn(cards, matchId),
      () => true,
    );
}

/** Every challenge you're part of or invited to, newest data first. `today` is the viewer's local date key. */
export function useChallenges(today: string | null) {
  const list = useQuery({ ...listQuery, enabled: !!today });
  const invites = useQuery({ queryKey: ["challenges", "invites"], queryFn: () => getJson("predictions/challenges/invites", Invites), enabled: !!today });
  const loading = !today || list.isPending || invites.isPending;
  const error = list.isError && invites.isError;
  const byId = new Map<string, Card>();
  for (const c of [...(list.data ?? []), ...(invites.data?.items ?? [])]) byId.set(c.id, c);
  const all = today ? [...byId.values()].map((c) => toChallenge(c, today)) : [];
  return { all, invites: all.filter((c) => c.status === "invited"), loading, error };
}

/** Joining resolves true once the server has you in; the lists refresh behind it. */
export function useJoinChallenge() {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/predictions/challenges/${id}/join`, { method: "POST" });
      if (!res.ok) throw new ApiError(res.status === 401 ? "unauthorized" : res.status === 402 ? "insufficient_balance" : "server", `HTTP ${res.status}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["challenges"] }),
  });
  return (id: string) => m.mutateAsync(id).then(() => true, () => false);
}

/**
 * The share link without its scheme (the ticket and `https://${link}` add it back). It's this app's own
 * `/join/<code>` page, not the backend's Telegram bot link: friends open the challenge right in the browser.
 * Falls back to the server's link when there's no code (or no browser to know our address).
 */
export const linkOf = (c: Pick<Card, "inviteLink" | "inviteCode">) => {
  const origin = typeof location === "undefined" ? "" : location.host;
  if (c.inviteCode && origin) return `${origin}/join/${encodeURIComponent(c.inviteCode)}`;
  return (c.inviteLink ?? "").replace(/^https?:\/\//, "");
};

export type ChallengeDetail = { card: Card; standings: Detail["standings"]; payout: { pot: number; winnerTakes: number } | null };

const toDetail = (d: Detail): ChallengeDetail => ({ card: d.challenge, standings: d.standings, payout: d.payout ?? null });
const detailKey = (id: string) => ["challenges", "detail", id] as const;

export const useChallengeDetail = (id: string) =>
  useQuery({ queryKey: detailKey(id), queryFn: async () => toDetail(await getJson(`predictions/challenges/${id}`, Detail)), enabled: !!id });

/** Your own picks in a challenge, read back from your row of the table. */
export const myPicks = (d: ChallengeDetail | undefined): Prediction[] => toPicks(d?.standings.find((s) => s.you)?.picks ?? []);

/**
 * Saves your picks in a challenge (`PUT /challenges/{id}/picks`, it replaces them). Coin-free: no stakes.
 * They lock at kickoff. Resolves true once the server has them; the detail it answers with lands in the cache.
 */
export function useSaveChallengePicks(id: string) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (items: Prediction[]) => {
      const res = await fetch(`/api/predictions/challenges/${id}/picks`, {
        method: "PUT",
        headers: { "content-type": "application/json", "idempotency-key": newIdempotencyKey(`picks_${id}`) },
        body: JSON.stringify({ picks: items.map((p) => ({ market: MARKET_OF[p.type], pick: p.pick })) }),
      });
      if (!res.ok) throw new ApiError(res.status === 401 ? "unauthorized" : "server", `HTTP ${res.status}`);
      return toDetail(Detail.parse(await res.json()));
    },
    onSuccess: (d) => qc.setQueryData(detailKey(id), d),
  });
  return (items: Prediction[]) => m.mutateAsync(items).then(() => true, () => false);
}

export type NewChallenge = { matchId: string; name: string; entry: number; userIds?: string[] };
/** The challenge as the server made it: the ticket shows these, not the form's own values. */
export type MadeChallenge = { id: string; code: string; link: string; name: string; entry: number; players: number; pot: number };

/** The create/invite endpoints take at most 20 friends per call; larger picks are batched in front. */
export const INVITE_BATCH = 20;

/** Creates a challenge; rejects with the server's reason so the form can say what it refused. */
export function useCreateChallenge() {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (body: NewChallenge) => {
      let res: Response;
      try {
        res = await fetch("/api/predictions/challenges", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      } catch {
        throw new ApiError("offline");
      }
      if (!res.ok) throw await responseError(res);
      return Detail.parse(await res.json()).challenge;
    },
    // the entry left your wallet: the balance on screen is the server's again
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ["challenges"] }), qc.invalidateQueries({ queryKey: gamificationKeys.progress })]),
  });
  return (body: NewChallenge) =>
    m.mutateAsync(body).then((c): MadeChallenge => ({ id: c.id, code: c.inviteCode ?? "", link: linkOf(c), name: c.name, entry: c.entry, players: c.members.length, pot: c.pot ?? c.entry * c.members.length }));
}

/** Invites the picked friends to a challenge you just made (`POST /challenges/{id}/invites`, 204), 20 per call. Throws the server's reason. */
export async function inviteFriendsToChallenge(id: string, userIds: string[]): Promise<void> {
  for (let i = 0; i < userIds.length; i += INVITE_BATCH) {
    let res: Response;
    try {
      res = await fetch(`/api/predictions/challenges/${id}/invites`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userIds: userIds.slice(i, i + INVITE_BATCH) }),
      });
    } catch {
      throw new ApiError("offline");
    }
    if (!res.ok) throw await responseError(res);
  }
}

const Messages = z.object({
  items: z.array(z.object({ id: z.coerce.string(), user: Person, text: z.string(), sentAt: z.string() })),
});

/** The challenge's chat, oldest first. Polled, so a friend's message shows up within a few seconds. */
/** The chat; the live hub refetches it on every push (`useLiveSocket`), the poll is the fallback (6s without the hub, 30s with). */
export const useChallengeMessages = (id: string) =>
  useQuery({
    queryKey: ["challenges", "messages", id],
    queryFn: async () => (await getJson(`predictions/challenges/${id}/messages?limit=50`, Messages)).items.toSorted((a, b) => a.sentAt.localeCompare(b.sentAt)),
    refetchInterval: useHubConnected() ? 30_000 : 6_000,
  });

/** Sends a message; resolves true once the server has it. */
export function useSendMessage(id: string) {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (text: string) => {
      const res = await fetch(`/api/predictions/challenges/${id}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      if (!res.ok) throw new ApiError("server", `HTTP ${res.status}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["challenges", "messages", id] }),
  });
  return (text: string) => m.mutateAsync(text).then(() => true, () => false);
}

/** Looks a challenge up by its invite code, so you can see what you're joining. Throws when there is none. */
export async function lookupChallenge(code: string, today: string): Promise<ChallengeWithMatch> {
  return toChallenge(await getJson(`predictions/challenges/code/${encodeURIComponent(code)}`, Card), today);
}

/** Joins by code; resolves with the challenge id, or null when the server said no. */
export function useJoinByCode() {
  const qc = useQueryClient();
  const m = useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch("/api/predictions/challenges/join", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) });
      if (!res.ok) throw new ApiError(res.status === 402 ? "insufficient_balance" : "server", `HTTP ${res.status}`);
      return Detail.parse(await res.json()).challenge.id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["challenges"] }),
  });
  return (code: string) => m.mutateAsync(code).then((id) => id, () => null);
}
