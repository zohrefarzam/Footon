"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, X } from "lucide-react";

import { useToast } from "@/lib/toast";

/** A failed call in the player's words, above the dock. It stays until dismissed (an error shouldn't vanish before it's read). */
export function ToastHost() {
  const current = useToast((s) => s.current);
  const dismiss = useToast((s) => s.dismiss);
  const reduce = useReducedMotion();

  return (
    <>
      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {current && <span key={current.id}>{current.text}</span>}
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(100px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[430px] justify-center px-5">
        <AnimatePresence>
          {current && (
            <motion.div
              key={current.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, transition: { duration: 0.18 } }}
              transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-auto flex w-full items-start gap-3 rounded-3xl border border-loss/35 bg-surface-2 p-3 text-start shadow-[0_20px_48px_-16px_rgb(0_0_0/0.95)]"
            >
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-loss-soft text-loss">
                <CircleAlert className="size-5" />
              </span>
              <p className="min-w-0 flex-1 self-center text-[15px] leading-6 font-semibold text-balance text-foreground">{current.text}</p>
              <button
                type="button"
                onClick={() => dismiss(current.id)}
                aria-label="بستن پیام"
                className="-me-1 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none transition-[color,background-color,transform] duration-150 ease-spring hover:bg-surface-3 hover:text-foreground active:scale-90 focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
