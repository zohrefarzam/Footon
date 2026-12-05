import { describe, expect, it } from "vitest";

import { marketPayout } from "./economy";
import { pickLabel } from "./predictions";

describe("market prices", () => {
  it("pays stake × multiplier × boost, rounded down", () => {
    expect(marketPayout(100, 10.55)).toBe(1055);
    expect(marketPayout(250, 1.26)).toBe(315);
    expect(marketPayout(250, 1.26, 2)).toBe(630);
    expect(marketPayout(333, 1.15)).toBe(382);
  });

  it("labels server lines missing from the fixed lists", () => {
    expect(pickLabel("goals", "Over 2.5", "a", "b")).toBe("بیشتر از ۲٫۵");
    expect(pickLabel("goals", "Under 1.5", "a", "b")).toBe("کمتر از ۱٫۵");
    expect(pickLabel("result", "1", "چلسی", "لیورپول")).toBe("چلسی");
  });
});
