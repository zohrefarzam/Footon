"use client";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

/**
 * A short, non-blocking moment above the dock (streak tick, new badge, quest
 * done). Tap to dismiss; it never takes focus. The host announces its text.
 */
export function CelebrationToast({
  icon,
  eyebrow,
  title,
  detail,
  aside,
  tone = "neutral",
  onDismiss,
  dismissLabel,
}: {
  icon: React.ReactNode;
  eyebrow?: string;
  title: string;
  detail?: React.ReactNode;
  /** Right-hand slot, e.g. a ticking number. */
  aside?: React.ReactNode;
  /** `live` (amber) only for boosts (streaks, combos); `win` (soft lime) for something you completed. */
  tone?: "neutral" | "live" | "win";
  onDismiss: () => void;
  dismissLabel: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.button
      type="button"
      onClick={onDismiss}
      aria-label={`${title}. ${dismissLabel}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10, transition: { duration: 0.18 } }}
      transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 420, damping: 30 }}
      className="pointer-events-auto flex w-full items-center gap-4 rounded-3xl border border-line-raised bg-surface-2 px-5 py-4 text-start shadow-[0_20px_48px_-16px_rgb(0_0_0/0.95)] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
    >
      <span
        aria-hidden="true"
        className={cn("flex size-14 shrink-0 items-center justify-center rounded-full", tone === "live" ? "bg-live-soft text-live" : tone === "win" ? "bg-primary-soft text-primary" : "bg-surface-3 text-foreground")}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        {eyebrow && <span className="block mb-0.5 text-xs font-semibold tracking-[0.08em] text-muted-foreground">{eyebrow}</span>}
        <span className="block text-lg leading-snug font-bold text-balance">{title}</span>
        {detail && <span className="mt-1 block text-sm text-muted-foreground">{detail}</span>}
      </span>
      {aside}
    </motion.button>
  );
}
