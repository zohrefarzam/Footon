import { describe, expect, it } from "vitest";

import { StandingSchema, toStanding } from "./standing";

const raw = { userId: "00000000-0000-0000-0000-000000000001", globalRank: "1248", points: "640", exactScores: 2, right: "9", calls: 15, movement: "-3", division: {} };

describe("toStanding", () => {
  it("reads string or number fields and works out the hit rate", () => {
    expect(toStanding(StandingSchema.parse(raw))).toEqual({ rank: 1248, points: 640, exactScores: 2, right: 9, calls: 15, movement: -3, hitRate: 60 });
  });

  it("has no rank or hit rate before a settled call", () => {
    const s = toStanding(StandingSchema.parse({ ...raw, globalRank: null, right: 0, calls: 0 }));
    expect(s.rank).toBeUndefined();
    expect(s.hitRate).toBeUndefined();
  });
});
