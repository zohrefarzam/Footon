"use client";

import { create } from "zustand";

export type Toast = { id: number; text: string };

type ToastState = {
  current: Toast | null;
  seq: number;
  show: (text: string) => void;
  dismiss: (id: number) => void;
};

export const useToast = create<ToastState>()((set) => ({
  current: null,
  seq: 0,
  show: (text) => set((s) => ({ current: { id: s.seq + 1, text }, seq: s.seq + 1 })),
  dismiss: (id) => set((s) => (s.current?.id === id ? { current: null } : s)),
}));

/** Show a toast above the dock; the next one replaces it. */
export const showToast = (text: string) => useToast.getState().show(text);
