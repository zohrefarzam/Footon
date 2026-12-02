"use client";

/**
 * The admin panel's local data, for the sections the backend admin service does not cover yet (banners,
 * predictions, shop, missions, treasury, players): changes last until a reload and reach no player.
 * Teams, admin accounts and the audit log are on the backend (`lib/admin/api.ts`, `lib/admin/queries.ts`).
 * shortcut: in-memory only, swap each slice for its admin endpoint once the backend has them.
 */
import { create } from "zustand";

import { defaultFlags, mockConfig } from "@/lib/gamification/config";
import { CATALOG } from "@/lib/gamification/api/mock-shop";
import { QUEST_TEMPLATES } from "@/lib/gamification/api/mock-quests";
import type { ItemLook, ShopSlot } from "@/lib/gamification/schemas";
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
import { matches, promos, type Promo } from "@/lib/mock-data";
import { PREDICTION_TYPES, type PredictionType } from "@/lib/predictions";
import { ADMIN_USERS, type AdminUser } from "./users";

export type AdminMarket = { type: PredictionType; enabled: boolean; minStake: number; /** 0 = locks at kickoff; 45 = open through the first half. */ locksAtMinute: number };
export type AdminShopItem = { id: string; slot: ShopSlot; name: string; price: number; level: number; enabled: boolean; /** The drawn design (a preset from the catalogue); an uploaded `image` wins over it. */ look?: ItemLook; image?: string };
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
  banners: Promo[];
  markets: AdminMarket[];
  /** Match ids whose wins pay the boost. */
  boosted: string[];
  shop: AdminShopItem[];
  quests: AdminQuest[];
  treasury: Treasury;
  users: AdminUser[];
};

type AdminState = AdminData & {
  /** The last change, for the "saved" toast; `id` makes the same text play again. */
  flash: { id: number; text: string } | null;
  set: <K extends keyof AdminData>(key: K, value: AdminData[K]) => void;
  notify: (text: string) => void;
};

const level = (u: (typeof CATALOG)[number]["unlock"]) => (typeof u === "number" ? u : mockConfig.unlocks[u]);

export const useAdmin = create<AdminState>()((set) => ({
  banners: promos,
  markets: PREDICTION_TYPES.map((type) => ({ type, enabled: true, minStake: PREDICTION_MIN_STAKE[type], locksAtMinute: 0 })),
  boosted: matches.filter((m) => m.boost).map((m) => m.id),
  shop: CATALOG.map((c) => ({ id: c.id, slot: c.slot, look: c.look, name: c.name, price: c.price === "firstKit" ? defaultFlags.firstKitPrice : c.price, level: level(c.unlock), enabled: true })),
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
  users: ADMIN_USERS,
  flash: null,
  set: (key, value) => set({ [key]: value } as Partial<AdminData>),
  notify: (text) => set({ flash: { id: Date.now(), text } }),
}));

/** Replaces the row with `id` (or appends it when new). */
export const upsert = <T extends { id: string }>(rows: T[], row: T) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]);
