"use client";

import { useEffect } from "react";
import { stagger, useAnimate, useReducedMotion } from "motion/react";

import { Coin } from "./coin";
import { NumberTicker } from "./number-ticker";
import { useSplashDone } from "./splash-gate";
import { useProgress } from "@/lib/gamification/queries";
import { formatNumber } from "@/lib/format";

const live = !!process.env.NEXT_PUBLIC_GAMIFICATION_API;

/**
 * The wallet's balance with its entrance: three coins drop onto the stack, bottom one first,
 * while the figure counts up to the server's balance. Plays on every visit, after the splash.
 */
export function WalletBalance({ fallback }: { fallback: number }) {
  const ready = useSplashDone();
  const reduce = useReducedMotion();
  const server = useProgress().data?.coins.free;
  const coins = live ? server : fallback;
  const [scope, animate] = useAnimate<HTMLDivElement>();

  // an effect, not `initial`: a route kept hidden by cacheComponents re-runs effects on return, so the drop replays
  useEffect(() => {
    if (!ready) return;
    const els = scope.current.querySelectorAll("[data-coin]");
    if (reduce) {
      animate(els, { opacity: 1, y: 0, rotate: 0 }, { duration: 0 });
      return;
    }
    const controls = animate(
      els,
      { opacity: [0, 1], y: [-56, 0], rotate: [-18, 0] },
      { type: "spring", stiffness: 420, damping: 22, delay: stagger(0.14, { from: "last" }) },
    );
    return () => controls.stop();
  }, [ready, reduce, animate, scope]);

  return (
    <div ref={scope} className="flex items-end justify-between gap-4 px-5 pt-5 pb-6">
      <div className="min-w-0">
        <h2 id="balance-title" className="text-[13px] font-medium text-muted-foreground">
          سکه‌هات
        </h2>
        <p className="mt-2.5 font-display text-[64px] leading-[0.85] font-bold text-live max-[359px]:text-[52px]">
          {coins === undefined ? (
            <span aria-hidden="true" className="text-dim">
              {formatNumber(0)}
            </span>
          ) : (
            <NumberTicker value={ready ? coins : 0} duration={reduce ? 0 : 1.1} />
          )}
        </p>
        <p className="mt-3 text-xs text-muted-foreground">برای ورودی چالش‌ها و چیزهای باشگاهت.</p>
      </div>
      <span aria-hidden="true" className="flex shrink-0 flex-col items-center pb-1">
        {[0, 1, 2].map((i) => (
          <span key={i} data-coin="" style={{ opacity: 0, zIndex: 3 - i }} className={i > 0 ? "relative -mt-9" : "relative"}>
            <Coin className="size-12 text-lg" />
          </span>
        ))}
      </span>
    </div>
  );
}
