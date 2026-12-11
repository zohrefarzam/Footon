"use client";

import { useReducer, useState } from "react";

import { needsBacking, readLogo } from "@/lib/luminance";
import { cn } from "@/lib/utils";

const SAMPLE = 16;
/** Whether each link needs a backing, read once. Shared by every logo on the page. */
const readings = new Map<string, boolean>();
let scratch: CanvasRenderingContext2D | null | undefined;

/** Reads the pixels of an image that has already loaded, on one shared canvas: no second download, no allocation per logo. */
function read(img: HTMLImageElement): boolean {
  try {
    scratch ??= Object.assign(document.createElement("canvas"), { width: SAMPLE, height: SAMPLE }).getContext("2d", { willReadFrequently: true });
    if (!scratch) return false;
    scratch.clearRect(0, 0, SAMPLE, SAMPLE);
    scratch.drawImage(img, 0, 0, SAMPLE, SAMPLE);
    return needsBacking(readLogo(scratch.getImageData(0, 0, SAMPLE, SAMPLE).data));
  } catch {
    return false; // a tainted canvas: the host didn't allow reading the pixels
  }
}

/**
 * A club or competition logo. Logos are drawn for light pages, so a dark one (navy, black) disappears
 * on the dark ground: its luminance and its share of near-black pixels are read from the picture the browser already loaded, and a dark
 * one gets a light backing while a bright one is left alone. When the pixels can't be read it stays as it was.
 */
export function LogoImage({ src, className, onError }: { src: string; className?: string; onError?: () => void }) {
  // the picture is asked for with CORS so its pixels can be read; a host that refuses it gets a plain request
  const [cors, setCors] = useState(true);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const backed = readings.get(src) === true;

  const measure = (img: HTMLImageElement) => {
    if (!cors || readings.has(src) || !img.naturalWidth) return;
    const value = read(img);
    readings.set(src, value);
    if (value) redraw(); // only a logo that needs a backing renders again
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      // already loaded (cached, or finished before hydration): onLoad won't fire again
      ref={(img) => {
        if (img?.complete) measure(img);
      }}
      src={src}
      alt=""
      loading="lazy"
      crossOrigin={cors ? "anonymous" : undefined}
      onLoad={(e) => measure(e.currentTarget)}
      onError={() => (cors ? setCors(false) : onError?.())}
      data-backed={backed || undefined}
      className={cn("object-contain", backed && "-m-1 box-content rounded-full bg-white/90 p-1", className)}
    />
  );
}
