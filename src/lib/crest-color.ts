"use client";

import { useEffect, useState } from "react";

/**
 * A club's colour, read from its crest image: the most common clearly coloured hue (white, black and
 * greys skipped), lifted to a lightness that reads on the dark ground (text ≥ 4.5:1 on `surface`).
 * A crest with no real colour (black and white clubs) gives a light neutral. `null` until it's read,
 * or when the image can't be read (no logo, CORS): callers then keep their fallback colour.
 */
const cache = new Map<string, string | null>();

type Hsl = [number, number, number];

function rgbToHsl(r: number, g: number, b: number): Hsl {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

const NEUTRAL = "hsl(150 12% 88%)";

/** Pure: the colour for a crest's pixels (RGBA bytes). Exported for tests. */
export function dominantColor(px: Uint8ClampedArray): string {
  const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0 }));
  let colored = 0;
  let opaque = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    opaque++;
    const [h, s, l] = rgbToHsl(px[i], px[i + 1], px[i + 2]);
    if (s < 0.35 || l < 0.15 || l > 0.9) continue;
    colored++;
    const bin = bins[Math.floor(h / 15) % 24];
    const w = s;
    bin.w += w;
    bin.h += h * w;
    bin.s += s * w;
  }
  // under 8% coloured pixels: a black-and-white crest
  if (!opaque || colored / opaque < 0.08) return NEUTRAL;
  const top = bins.reduce((a, b) => (b.w > a.w ? b : a));
  const h = Math.round(top.h / top.w);
  const s = Math.round(Math.min(0.85, Math.max(0.5, top.s / top.w)) * 100);
  return `hsl(${h} ${s}% 64%)`;
}

function read(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const size = 32;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, size, size);
        resolve(dominantColor(ctx.getImageData(0, 0, size, size).data));
      } catch {
        resolve(null); // a tainted canvas: the host didn't allow reading it
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function useCrestColor(logo: string | undefined) {
  // bumped when a read lands, so the cached colour renders; the colour itself always comes from the cache
  const [, setRead] = useState(0);
  useEffect(() => {
    if (!logo || cache.has(logo)) return;
    let live = true;
    read(logo).then((c) => {
      cache.set(logo, c);
      if (live) setRead((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [logo]);
  return logo ? (cache.get(logo) ?? null) : null;
}

/** Hue of an `hsl(...)` colour from `dominantColor`, or null for the neutral. */
export function hueOf(c: string | null) {
  if (!c || c === NEUTRAL) return null;
  const m = /^hsl\((\d+)/.exec(c);
  return m ? Number(m[1]) : null;
}
