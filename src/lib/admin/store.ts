"use client";

/**
 * The admin panel's local data, for the sections the backend admin service does not cover yet (predictions,
 * missions, treasury): changes last until a reload and reach no player.
 * Teams, admin accounts and the audit log are on the backend (`lib/admin/api.ts`, `lib/admin/queries.ts`).
 * shortcut: in-memory only, swap each slice for its admin endpoint once the backend has them.
 */
import { create } from "zustand";

import { QUEST_TEMPLATES } from "@/lib/gamification/api/mock-quests";
import {
  BOOST_MULTIPLIER,
  ENTRY_TIERS,
  FREE_TABLE_REWARDS,
  FREE_TABLE_WEEKLY_CAP,
  PAYOUT_MULTIPLIER,
  POINTS_PER_RIGHT_CALL,
  POOL_BURN,
  PREDICTION_MIN_STAKE,
  STARTER_TOTAL,
} from "@/lib/economy";
import { matches } from "@/lib/mock-data";
import { PREDICTION_TYPES, type PredictionType } from "@/lib/predictions";

export type AdminMarket = { type: PredictionType; enabled: boolean; minStake: number; /** 0 = locks at kickoff; 45 = open through the first half. */ locksAtMinute: number };
export type AdminQuest = { id: string; kind: "daily" | "weekly" | "seasonal" | "group"; title: string; target: number; xp: number; coins: number; level: number; enabled: boolean };
export type Treasury = {
  starterTotal: number;
  entryTiers: number[];
  poolBurnPercent: number;
  freeTableRewards: number[];
  freeTableWeeklyCap: number;
  payoutMultiplier: number;
  boostMultiplier: number;
  pointsPerRightCall: number;
};

type AdminData = {
  markets: AdminMarket[];
  /** Match ids whose wins pay the boost. */
  boosted: string[];
  quests: AdminQuest[];
  treasury: Treasury;
};

type AdminState = AdminData & {
  /** The last change, for the "saved" toast; `id` makes the same text play again. */
  flash: { id: number; text: string; tone: "ok" | "error" } | null;
  set: <K extends keyof AdminData>(key: K, value: AdminData[K]) => void;
  notify: (text: string) => void;
  /** A failure: the same toast in the red, and it stays longer. */
  fail: (text: string) => void;
};

export const useAdmin = create<AdminState>()((set) => ({
  markets: PREDICTION_TYPES.map((type) => ({ type, enabled: true, minStake: PREDICTION_MIN_STAKE[type], locksAtMinute: 0 })),
  boosted: matches.filter((m) => m.boost).map((m) => m.id),
  quests: QUEST_TEMPLATES.map((q) => ({ id: q.id, kind: q.kind, title: q.title, target: q.target, xp: q.reward.xp, coins: q.reward.coins, level: q.requiredLevel, enabled: true })),
  treasury: {
    starterTotal: STARTER_TOTAL,
    entryTiers: [...ENTRY_TIERS],
    poolBurnPercent: POOL_BURN * 100,
    freeTableRewards: [...FREE_TABLE_REWARDS],
    freeTableWeeklyCap: FREE_TABLE_WEEKLY_CAP,
    payoutMultiplier: PAYOUT_MULTIPLIER,
    boostMultiplier: BOOST_MULTIPLIER,
    pointsPerRightCall: POINTS_PER_RIGHT_CALL,
  },
  flash: null,
  set: (key, value) => set({ [key]: value } as Partial<AdminData>),
  notify: (text) => set({ flash: { id: Date.now(), text, tone: "ok" } }),
  fail: (text) => set({ flash: { id: Date.now(), text, tone: "error" } }),
}));

/** Replaces the row with `id` (or appends it when new). */
export const upsert = <T extends { id: string }>(rows: T[], row: T) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]);
