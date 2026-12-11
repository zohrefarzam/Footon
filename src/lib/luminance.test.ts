import { describe, expect, it } from "vitest";

import { needsBacking, readLogo, relativeLuminance } from "./luminance";

const px = (r: number, g: number, b: number, a = 255) => [r, g, b, a];

describe("luminance", () => {
  it("puts black at 0 and white at 1", () => {
    expect(relativeLuminance(0, 0, 0)).toBe(0);
    expect(relativeLuminance(255, 255, 255)).toBeCloseTo(1);
  });
  it("ignores transparent pixels", () => {
    expect(readLogo([...px(0, 0, 0), ...px(255, 255, 255, 0)])).toEqual({ average: 0, darkShare: 1 });
    expect(readLogo(px(255, 255, 255, 0))).toBeNull();
  });
  it("backs a dark logo, leaves a bright one", () => {
    expect(needsBacking(readLogo(px(10, 10, 40)))).toBe(true);
    expect(needsBacking(readLogo(px(220, 30, 40)))).toBe(false);
    expect(needsBacking(null)).toBe(false);
  });
  it("backs a crest that is bright on average but has a lot of black in it", () => {
    const crest = [...Array(3).fill(px(255, 255, 255)).flat(), ...px(0, 0, 0)]; // a quarter black
    expect(readLogo(crest)!.average).toBeGreaterThan(0.12);
    expect(needsBacking(readLogo(crest))).toBe(true);
  });
});
