"use client";

import { motion, useReducedMotion } from "motion/react";

import { NumberTicker } from "@/components/footon/number-ticker";
import { formatNumber, formatPercent } from "@/lib/format";

/** Your hit rate as a ring that fills on open (the one moving thing: "this is where you stand"). */
export function HitRing({ pct, right, calls, size = 128, stroke = 9 }: { pct: number; right: number; calls: number; size?: number; stroke?: number }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  return (
    <div
      role="img"
      aria-label={`${formatPercent(pct)} درست: ${formatNumber(right)} از ${formatNumber(calls)} پیش‌بینی`}
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 rtl:-scale-y-100" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        {pct > 0 && (
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--primary)"
            strokeWidth={stroke}
            strokeLinecap="round"
            initial={{ pathLength: reduce ? pct / 100 : 0 }}
            animate={{ pathLength: pct / 100 }}
            transition={{ duration: reduce ? 0 : 1, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          />
        )}
      </svg>
      <div aria-hidden="true" className="absolute flex flex-col items-center">
        <span className="flex items-baseline font-display leading-none font-bold">
          <span style={{ fontSize: Math.round(size * 0.31) }}>{pct > 0 ? <NumberTicker value={pct} /> : "—"}</span>
          <span className="text-lg text-muted-foreground">٪</span>
        </span>
        <span className="mt-1 text-[11px] font-semibold text-muted-foreground">درست</span>
      </div>
    </div>
  );
}
