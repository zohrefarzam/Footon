"use client";

import { useState } from "react";

import { formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Parts of one whole, as a donut. Colour follows the panel's roles: callers pass a token for slices that
 * mean something (lime = succeeded, loss = failed), otherwise slices take the neutral ladder in order.
 * Identity never rides on colour alone: the legend names every slice with its count and share, and an
 * optional `glyph` adds a shape. Hover or focus a legend row to light its slice and read it in the centre.
 */
export type Slice = { key: string; label: string; value: number; color?: string; glyph?: React.ReactNode };

/** Neutral steps, lightest first, for slices without a meaning of their own. */
const NEUTRAL = ["var(--foreground)", "var(--muted-foreground)", "var(--subtle)", "var(--dim)"];

const R = 42;
const STROKE = 14;
const C = 2 * Math.PI * R;
/** The surface gap between slices, in px along the ring. */
const GAP = 2.5;

export function Donut({ slices, total: totalLabel, empty = "هنوز چیزی نیست." }: { slices: Slice[]; total: string; empty?: string }) {
  const [active, setActive] = useState<string | null>(null);
  const shown = slices.filter((s) => s.value > 0);
  const sum = shown.reduce((n, s) => n + s.value, 0);
  const colorOf = (s: Slice, i: number) => s.color ?? NEUTRAL[i % NEUTRAL.length];
  const focus = slices.find((s) => s.key === active);

  let offset = 0;
  return (
    <div className="flex items-center gap-5">
      <div className="relative size-32 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={slices.map((s) => `${s.label} ${formatNumber(s.value)}`).join("، ")}>
          <circle cx="50" cy="50" r={R} fill="none" stroke="var(--track)" strokeWidth={STROKE} />
          {sum > 0 &&
            shown.map((s) => {
              const i = slices.indexOf(s);
              const len = (s.value / sum) * C;
              const dash = shown.length > 1 ? Math.max(len - GAP, 0.5) : len;
              const el = (
                <circle
                  key={s.key}
                  cx="50"
                  cy="50"
                  r={R}
                  fill="none"
                  stroke={colorOf(s, i)}
                  strokeWidth={active === s.key ? STROKE + 3 : STROKE}
                  strokeDasharray={`${dash} ${C - dash}`}
                  strokeDashoffset={-offset}
                  className={cn("transition-[opacity,stroke-width] duration-200", active && active !== s.key && "opacity-35")}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        {/* the centre: the whole, or the slice you're on */}
        <span className="absolute inset-0 flex flex-col items-center justify-center text-center" aria-hidden="true">
          <span className="font-display text-[26px] leading-none font-bold">{formatNumber(focus ? focus.value : sum)}</span>
          <span className="mt-1 max-w-20 truncate text-[11px] text-muted-foreground">{focus ? focus.label : totalLabel}</span>
        </span>
      </div>

      {sum === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex min-w-0 flex-1 flex-col gap-1" onMouseLeave={() => setActive(null)}>
          {slices.map((s, i) => (
            <li key={s.key}>
              <button
                type="button"
                onMouseEnter={() => setActive(s.key)}
                onFocus={() => setActive(s.key)}
                onBlur={() => setActive(null)}
                aria-label={`${s.label}: ${formatNumber(s.value)} (${formatPercent(sum ? (s.value / sum) * 100 : 0)})`}
                className={cn(
                  "flex w-full items-center gap-2 rounded-sm px-1.5 py-1 text-start text-[13px] outline-none transition-colors hover:bg-surface-hover focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  active === s.key && "bg-surface-hover",
                )}
              >
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: colorOf(s, i) }} aria-hidden="true" />
                {s.glyph && <span className="flex w-3 shrink-0 justify-center" aria-hidden="true">{s.glyph}</span>}
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{s.label}</span>
                <span className="font-display text-[15px] font-bold">{formatNumber(s.value)}</span>
                <span className="w-9 text-end text-[11px] text-muted-foreground">{formatPercent(sum ? (s.value / sum) * 100 : 0)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A chart's frame: one plain card, a title, an optional quiet link, and a "demo data" mark when it applies. */
export function ChartCard({ title, demo, action, children }: { title: string; demo?: boolean; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={cn("flex flex-col gap-4 rounded-xl border p-4 lg:p-5", demo ? "border-dashed border-line-strong bg-dots" : "border-line bg-surface")}>
      <header className="flex items-center gap-2">
        <h2 className="flex-1 text-[13px] font-medium text-muted-foreground">{title}</h2>
        {demo && <span className="rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[11px] text-muted-foreground">آزمایشی</span>}
        {action}
      </header>
      {children}
    </section>
  );
}
