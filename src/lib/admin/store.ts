"use client";

/**
 * The admin panel's local data, for the sections the backend admin service does not cover yet (predictions):
 * changes last until a reload and reach no player.
 * Teams, admin accounts, the audit log, the coin ledger and starter missions are on the backend
 * (`lib/admin/api.ts`, `lib/admin/queries.ts`).
 * shortcut: in-memory only, swap each slice for its admin endpoint once the backend has them.
 */
import { create } from "zustand";

import { PREDICTION_MIN_STAKE } from "@/lib/economy";
import { matches } from "@/lib/mock-data";
import { PREDICTION_TYPES, type PredictionType } from "@/lib/predictions";

export type AdminMarket = { type: PredictionType; enabled: boolean; minStake: number; /** 0 = locks at kickoff; 45 = open through the first half. */ locksAtMinute: number };

type AdminData = {
  markets: AdminMarket[];
  /** Match ids whose wins pay the boost. */
  boosted: string[];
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
  flash: null,
  set: (key, value) => set({ [key]: value } as Partial<AdminData>),
  notify: (text) => set({ flash: { id: Date.now(), text, tone: "ok" } }),
  fail: (text) => set({ flash: { id: Date.now(), text, tone: "error" } }),
}));

/** Replaces the row with `id` (or appends it when new). */
export const upsert = <T extends { id: string }>(rows: T[], row: T) => (rows.some((r) => r.id === row.id) ? rows.map((r) => (r.id === row.id ? row : r)) : [...rows, row]);
