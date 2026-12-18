import { formatNumber, ltr } from "./format";

/**
 * Lucky Fan's in-game economy: the fixed rules every coin screen reads from.
 * Source: "Lucky Fan internal economy" (strategy doc). Keep the numbers here so the
 * UI never hard-codes a price, a cap or a split.
 *
 * Three things never mix:
 *   points — skill. Only right calls earn them. Rank and prizes use points only.
 *   coins  — play money. Earned (missions, play, invites) or bought. Pays entries,
 *            leagues, moments and looks. Never cashed out, never sent to anyone.
 *   prizes — real things from a sponsor or from us, by weekly/monthly rank.
 */

/** Coin table entry, per player per match. The cap is the top tier. */
export const ENTRY_TIERS = [500, 1500, 2500] as const;
export type EntryTier = (typeof ENTRY_TIERS)[number];

/**
 * The old pool rule (5% burn, 70/30 from 5 players), retired by peer-to-peer challenges. Only the admin
 * treasury demo still reads these; nothing a player sees uses them. Remove with that demo.
 */
export const POOL_BURN = 0.05;
export const SPLIT_FROM = 5;
export const SPLIT = [0.7, 0.3] as const;

/** Free table: always open on every match. Coins to the top three, capped weekly. */
export const FREE_TABLE_REWARDS = [400, 300, 200] as const;
export const FREE_TABLE_WEEKLY_CAP = 2000;

export const COSTS = {
  createLeague: 1500,
  chatQuestion: 250,
} as const;

/**
 * Predictions (Win / draw, Goals, Cards…) each carry a coin stake. The player
 * picks the amount, at least this minimum, unless the challenge fixed it.
 */
export const PREDICTION_MIN_STAKE = {
  score: 100,
  result: 100,
  goals: 100,
  corners: 100,
  yellows: 100,
  red: 200,
  penalty: 200,
} as const satisfies Record<string, number>;

/** Quick-pick stakes under the amount field. */
export const STAKE_STEPS = [100, 250, 500, 1000] as const;

/** A right prediction pays back this many times its stake (stake included). */
export const PAYOUT_MULTIPLIER = 2;
/** Big matches (`match.boost`) multiply what a right prediction pays again. */
export const BOOST_MULTIPLIER = 2;
/** Points for a right call. Skill only, never boosted, never bought. */
export const POINTS_PER_RIGHT_CALL = 50;

/** Coins a right prediction pays: `payout(250)` → 500, on a 2x match → 1,000. */
export const payout = (stake: number, boosted = false) => stake * PAYOUT_MULTIPLIER * (boosted ? BOOST_MULTIPLIER : 1);

/**
 * Coins a right prediction pays at the server's price: stake × the pick's multiplier × the match boost, rounded down.
 * shortcut: assumes `boost` is not already in `multiplier`; check with the backend once a boosted match is priced.
 */
export const marketPayout = (stake: number, multiplier: number, boost = 1) => Math.floor(stake * multiplier * boost);

/** Every coin starter missions can pay out over the first seven days. */
export const STARTER_TOTAL = 15000;
export const STARTER_DAYS = 7;

export type PoolSplit = {
  pool: number;
  /** Nothing burns any more; kept so older screens read 0. */
  burned: number;
  /** Payouts by finishing place: always [winner], who takes the whole pot. */
  payouts: number[];
};

/**
 * How one challenge pot pays out: everyone's entry goes in and one winner takes all of it
 * (no burn, no split; the server always breaks ties). 4 × 1,500 → pot 6,000, winner 6,000.
 */
export function splitPool(entry: number, players: number): PoolSplit {
  const pool = challengePot(entry, players);
  return { pool, burned: 0, payouts: [pool] };
}

/**
 * Friends' challenges (peer to peer): everyone pays the entry into one pot and a single winner takes
 * all of it (no burn; the server always breaks ties). Picks inside a challenge cost no coins; the
 * table reads points: 10 × the pick's multiplier for each right pick, 20 for each right live answer,
 * plus 5 for each live answer given. The server's `payout.winnerTakes` / `standings[].score` are the truth.
 */
export const CHALLENGE_POINTS = { perMultiplier: 10, liveRight: 20, liveAnswer: 5 } as const;
export const challengePot = (entry: number, players: number) => entry * players;
/** What a right challenge pick scores. shortcut: rounds like the server is assumed to; it only labels the chip. */
export const challengePickPoints = (multiplier = 1) => Math.round(CHALLENGE_POINTS.perMultiplier * multiplier);

/** `۱۰٬۰۰۰`: coins never show decimals. */
export const formatCoins = (n: number) => formatNumber(Math.round(n));

/** `+۱٬۵۰۰` / `−۵۰۰` with a real minus sign. */
export const formatDelta = (n: number) => ltr(`${n < 0 ? "−" : "+"}${formatCoins(Math.abs(n))}`);
