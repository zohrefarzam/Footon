import { describe, expect, it } from "vitest";

import { PerformanceSchema, strongestMarket, toPerformance } from "./performance";

const raw = {
  userId: "00000000-0000-0000-0000-000000000001",
  won: "4",
  lost: 2,
  void: 0,
  right: "9",
  calls: "15",
  pctRight: "60",
  exactScores: 1,
  markets: [
    { market: "Red", right: 1, calls: 1, pctRight: 100 },
    { market: "Corners", right: "3", calls: "4", pctRight: "75" },
    { market: "Goals", right: 0, calls: 0, pctRight: 0 },
  ],
  avgWinningMultiplier: "2.35",
  bestSlipPoints: "200",
  live: { answered: "5", right: "3" },
  form: {
    pctRight: 50,
    won: 1,
    lost: 1,
    void: 0,
    items: [
      { matchId: "a", homeTeam: "Arsenal", awayTeam: "Chelsea", kickoffUtc: "2026-12-01T18:00:00", result: "Lost", points: 0, right: 0, calls: 2 },
      { matchId: "b", homeTeam: "Arsenal", awayTeam: "Chelsea", kickoffUtc: "2026-12-10T18:00:00", result: "Won", points: "100", right: 2, calls: 2 },
    ],
  },
  coins: null,
};

describe("performance", () => {
  const p = toPerformance(PerformanceSchema.parse(raw));

  it("coerces string numbers and keeps a null coin record", () => {
    expect(p.calls).toBe(15);
    expect(p.avgWinningMultiplier).toBe(2.35);
    expect(p.live).toEqual({ answered: 5, right: 3 });
    expect(p.coins).toBeNull();
  });

  it("drops uncalled markets, labels them in Persian, best rate first", () => {
    expect(p.markets.map((m) => m.type)).toEqual(["red", "corners"]);
    expect(p.markets[1].label).toBe("کرنرها");
  });

  it("only calls a market strongest with enough calls", () => {
    expect(strongestMarket(p)?.type).toBe("corners");
  });

  it("lists recent matches newest first with outcomes", () => {
    expect(p.form.matches.map((m) => [m.id, m.result])).toEqual([
      ["b", "W"],
      ["a", "L"],
    ]);
    expect(p.form.matches[0].kickoffUtc.endsWith("Z")).toBe(true);
  });
});
