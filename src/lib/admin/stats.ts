/**
 * Small, pure counts for the admin overview. Days are calendar days in the viewer's timezone
 * (the panel is used in Iran; the browser's zone is the one that matches the admin's day).
 */
import type { AuditAction, AuditOutcome } from "./api";

/** `YYYY-MM-DD` of a moment, in the given zone. */
export function dayKey(at: Date | string, timeZone?: string) {
  // en-CA prints ISO-style dates
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
}

export type DayCount = { day: string; date: Date; count: number; byOutcome: Record<AuditOutcome, number> };

const emptyOutcomes = (): Record<AuditOutcome, number> => ({ Succeeded: 0, Rejected: 0, Failed: 0 });

/** One entry per day for the last `days` days (oldest first, today last), zeros included. */
export function actionsPerDay(actions: AuditAction[], days: number, now = new Date(), timeZone?: string): DayCount[] {
  const out: DayCount[] = [];
  for (let i = days - 1; i >= 0; i--) {
    // noon steps keep DST shifts from skipping or doubling a day
    const date = new Date(now);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - i);
    out.push({ day: dayKey(date, timeZone), date, count: 0, byOutcome: emptyOutcomes() });
  }
  const index = new Map(out.map((d, i) => [d.day, i]));
  for (const a of actions) {
    const i = index.get(dayKey(a.occurredAtUtc, timeZone));
    if (i === undefined) continue;
    out[i].count++;
    out[i].byOutcome[a.outcome]++;
  }
  return out;
}

export function outcomeSplit(actions: AuditAction[]) {
  const split = emptyOutcomes();
  for (const a of actions) split[a.outcome]++;
  return split;
}

/** The `n` most frequent values of `key`, most first; ties keep the order they were first seen. */
export function topBy<T>(items: T[], key: (t: T) => string, n = 5): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of items) counts.set(key(t), (counts.get(key(t)) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, n);
}
