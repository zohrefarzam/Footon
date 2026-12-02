import { describe, expect, it } from "vitest";

import type { AuditAction } from "./api";
import { actionsPerDay, outcomeSplit, topBy } from "./stats";

const act = (at: string, outcome: AuditAction["outcome"] = "Succeeded", adminUsername = "root", command = "SetPersianName"): AuditAction => ({
  id: at,
  adminId: "a",
  adminUsername,
  command,
  permission: null,
  target: null,
  payload: null,
  outcome,
  error: null,
  durationMs: 1,
  occurredAtUtc: at,
});

describe("admin overview stats", () => {
  const now = new Date("2026-12-02T09:00:00Z");

  it("counts per day in the zone, oldest first, zeros kept, outside the window dropped", () => {
    const days = actionsPerDay(
      [act("2026-12-02T08:00:00Z"), act("2026-12-01T21:00:00Z", "Failed"), act("2026-12-01T10:00:00Z"), act("2026-11-01T10:00:00Z")],
      3,
      now,
      "Asia/Tehran",
    );
    expect(days.map((d) => d.day)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02"]);
    // 21:00 UTC on the 1st is 00:30 on the 2nd in Tehran
    expect(days.map((d) => d.count)).toEqual([0, 1, 2]);
    expect(days[2].byOutcome.Failed).toBe(1);
  });

  it("splits outcomes and ranks the busiest", () => {
    const list = [act("2026-12-02T08:00:00Z", "Failed", "sara"), act("2026-12-02T08:01:00Z", "Rejected", "ali"), act("2026-12-02T08:02:00Z", "Succeeded", "ali")];
    expect(outcomeSplit(list)).toEqual({ Succeeded: 1, Rejected: 1, Failed: 1 });
    expect(topBy(list, (a) => a.adminUsername)).toEqual([
      { name: "ali", count: 2 },
      { name: "sara", count: 1 },
    ]);
    expect(topBy(list, (a) => a.adminUsername, 1)).toHaveLength(1);
  });
});
