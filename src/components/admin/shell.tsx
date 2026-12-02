"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FlaskConical, LogOut } from "lucide-react";

import { Winky } from "@/components/footon/winky";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";
import { ADMIN_SECTIONS } from "./sections";

/** Ends the admin session and goes back to the login screen. */
export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const out = async () => {
    setBusy(true);
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  };
  return (
    <button
      type="button"
      onClick={out}
      disabled={busy}
      className={cn(
        "flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold text-nav-muted outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 disabled:opacity-50",
        className,
      )}
    >
      <LogOut className="size-[18px] rtl:-scale-x-100" aria-hidden="true" />
      {busy ? "صبر کن…" : "خروج"}
    </button>
  );
}

/** Save confirmed: a drawn check and the word, above everything, gone after a moment. */
function SavedToast() {
  const flash = useAdmin((s) => s.flash);
  const [doneId, setDoneId] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const shown = flash && flash.id !== doneId ? flash : null;
  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setDoneId(flash.id), 2200);
    return () => clearTimeout(t);
  }, [flash]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-5">
      <AnimatePresence>
        {shown && (
          <motion.p
            key={shown.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="flex items-center gap-2.5 rounded-full border border-primary-line bg-surface-2 py-2 ps-2 pe-4 text-sm font-semibold shadow-[0_24px_48px_-20px_rgb(0_0_0/0.9)]"
          >
            <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-primary" aria-hidden="true">
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 6 9 17l-5-5" pathLength={1} className="animate-draw [stroke-dasharray:1]" />
              </svg>
            </span>
            {shown.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * The admin frame. Phones: one column, each screen with its own back button (like the app).
 * Desktop (lg): a sidebar on the start side with the sections and a sliding pill on the open one.
 * The admin is the one place `lg:` is allowed: it's a work tool used at a desk.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const active = ADMIN_SECTIONS.findLast((s) => path === s.href || path.startsWith(`${s.href}/`))?.href;

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-e border-line bg-surface px-4 py-6 lg:flex">
        <Link href="/admin" className="flex items-center gap-3 rounded-md px-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
          <Winky className="size-10" />
          <span>
            <span className="block text-[17px] font-bold">لاکی فن</span>
            <span className="block text-xs text-muted-foreground">پنل مدیریت</span>
          </span>
        </Link>
        <nav aria-label="بخش‌های مدیریت" className="flex flex-col gap-1">
          {ADMIN_SECTIONS.map(({ href, icon: Icon, title }) => {
            const on = active === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/60",
                  on ? "text-foreground" : "text-nav-muted hover:text-foreground",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="admin-nav-pill"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 -z-0 rounded-md border border-line-strong bg-surface-2"
                  />
                )}
                <Icon className="relative size-[18px]" aria-hidden="true" />
                <span className="relative">{title}</span>
                {on && <span aria-hidden="true" className="relative ms-auto size-1.5 rounded-full bg-primary" />}
              </Link>
            );
          })}
        </nav>
        <LogoutButton className="mt-auto" />
        <p className="flex gap-2 rounded-md border border-dashed border-line-strong bg-dots p-3 text-xs leading-relaxed text-muted-foreground">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          فعلاً روی دادهٔ آزمایشیه: تغییرها تا رفرش می‌مونن و به بازیکن‌ها نمی‌رسن.
        </p>
      </aside>
      <main className="mx-auto flex w-full max-w-[430px] flex-col gap-[18px] px-5 pt-3 pb-24 lg:max-w-[1120px] lg:gap-6 lg:px-10 lg:pt-8">{children}</main>
      <SavedToast />
    </div>
  );
}
