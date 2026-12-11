/** sRGB channel (0–255) to linear light, as WCAG defines it. */
const linear = (c: number) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance: 0 is black, 1 is white. */
export const relativeLuminance = (r: number, g: number, b: number) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

export type LogoReading = { /** Average luminance of the visible pixels, 0 to 1. */ average: number; /** Share of the visible pixels that are near-black, 0 to 1. */ darkShare: number };

/** A pixel below this reads as black on the app's dark green ground. */
const NEAR_BLACK = 0.05;

/**
 * Reads RGBA data: the average luminance and the share of near-black pixels, over the visible ones only
 * (transparent pixels don't count, so a logo on a clear background is judged by its ink alone). Null when nothing is visible.
 */
export function readLogo(rgba: ArrayLike<number>): LogoReading | null {
  let sum = 0;
  let weight = 0;
  let dark = 0;
  let seen = 0;
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const a = rgba[i + 3] / 255;
    if (a < 0.1) continue;
    const l = relativeLuminance(rgba[i], rgba[i + 1], rgba[i + 2]);
    sum += l * a;
    weight += a;
    seen++;
    if (l < NEAR_BLACK) dark++;
  }
  return weight ? { average: sum / weight, darkShare: dark / seen } : null;
}

/** Below this average a logo is too dark to read on the ground (about 2:1 against it). */
export const BACKING_BELOW = 0.12;
/** A navy or black crest with white in it averages brighter but loses its outline: this much near-black is enough for a backing. */
export const BACKING_DARK_SHARE = 0.2;

/** Should this logo sit on a light backing? */
export const needsBacking = (r: LogoReading | null) => !!r && (r.average < BACKING_BELOW || r.darkShare >= BACKING_DARK_SHARE);
