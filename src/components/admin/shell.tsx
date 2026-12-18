"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CircleAlert, FlaskConical, KeyRound, LogOut, Menu, UserRound, X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { Winky } from "@/components/footon/winky";
import { DialogOverlay } from "@/components/ui/dialog";
import { useAdmin } from "@/lib/admin/store";
import { cn } from "@/lib/utils";
import { ADMIN_SECTIONS } from "./sections";

/** Ends the admin session and goes back to the login screen. */
export function LogoutButton({ className }: { className?: string }) {
  const [busy, setBusy] = useState(false);
  const out = async () => {
    setBusy(true);
    await fetch("/api/admin/session", { method: "DELETE", signal: AbortSignal.timeout(5000) }).catch(() => null);
    // a full load, not router.replace + refresh: a soft navigation out of the signed-in panel could hang on
    // «صبر کن…» until a manual refresh, and the full load also drops every cached admin query from memory
    window.location.replace("/admin/login");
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

/** To the change-password screen (outside the panel frame). */
export function PasswordLink({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <Link
      href="/admin/password"
      onClick={onNavigate}
      className={cn(
        "flex h-11 items-center gap-3 rounded-md px-3 text-[15px] font-semibold text-nav-muted outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60",
        className,
      )}
    >
      <KeyRound className="size-[18px]" aria-hidden="true" />
      عوض کردن رمز
    </Link>
  );
}

/** Sections without a backend yet edit an in-memory copy; say so where it applies. */
export function DemoNote({ className, children = "این بخش هنوز به سرور وصل نیست: تغییرها تا رفرش می‌مونن و به بازیکن‌ها نمی‌رسن." }: { className?: string; children?: React.ReactNode }) {
  return (
    <p className={cn("flex gap-2 rounded-md border border-dashed border-line-strong bg-dots p-3 text-xs leading-relaxed text-muted-foreground", className)}>
      <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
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
    const t = setTimeout(() => setDoneId(flash.id), flash.tone === "error" ? 6000 : 2200);
    return () => clearTimeout(t);
  }, [flash]);

  return (
    <div role={shown?.tone === "error" ? "alert" : "status"} aria-live={shown?.tone === "error" ? "assertive" : "polite"} className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-5">
      <AnimatePresence>
        {shown && (
          <motion.p
            key={shown.id}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className={cn("flex max-w-full items-center gap-2.5 rounded-2xl border bg-surface-2 py-2 ps-2 pe-4 text-sm font-semibold shadow-[0_24px_48px_-20px_rgb(0_0_0/0.9)]", shown.tone === "error" ? "border-loss/40" : "border-primary-line")}
          >
            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", shown.tone === "error" ? "bg-loss-soft text-loss" : "bg-primary-soft text-primary")} aria-hidden="true">
              {shown.tone === "error" ? (
                <CircleAlert className="size-4" />
              ) : (
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" pathLength={1} className="animate-draw [stroke-dasharray:1]" />
                </svg>
              )}
            </span>
            <span className="min-w-0">{shown.text}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The sections as nav links: the open one carries a raised pill and the lime dot. */
function SectionNav({ active, pillId, onNavigate }: { active?: string; pillId: string; onNavigate?: () => void }) {
  return (
    <nav aria-label="بخش‌های مدیریت" className="flex flex-col gap-1">
      {ADMIN_SECTIONS.map(({ href, icon: Icon, title }) => {
        const on = active === href;
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={on ? "page" : undefined}
            className={cn(
              "relative flex h-11 shrink-0 items-center gap-3 rounded-md px-3 text-[15px] font-semibold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/60",
              on ? "text-foreground" : "text-nav-muted hover:text-foreground",
            )}
          >
            {on && (
              <motion.span
                layoutId={pillId}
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
  );
}

/** Who's signed in, change password, sign out: the foot of the sidebar and of the phone menu. */
function AccountBlock({ username, onNavigate }: { username: string; onNavigate?: () => void }) {
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-4">
      <span className="flex items-center gap-3 px-3 pb-1 text-xs text-muted-foreground">
        <UserRound className="size-4" aria-hidden="true" />
        <bdi lang="en" dir="ltr" className="truncate font-mono text-[13px] text-foreground">
          {username}
        </bdi>
      </span>
      <PasswordLink onNavigate={onNavigate} />
      <LogoutButton />
    </div>
  );
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/admin" onClick={onNavigate} className="flex items-center gap-3 rounded-md px-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
      <Winky className="size-10" />
      <span>
        <span className="block text-[17px] font-bold">لاکی فن</span>
        <span className="block text-xs text-muted-foreground">پنل مدیریت</span>
      </span>
    </Link>
  );
}

/**
 * Phones: a sticky top bar (menu button on the start side, the open section's name) and the sections in a
 * drawer that slides in from the start edge (the right, in RTL). Physical `right` on purpose, like `SIDE_PANEL`:
 * the admin is RTL only. The drawer closes on every navigation.
 */
function MobileBar({ username, section }: { username: string; section?: (typeof ADMIN_SECTIONS)[number] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-background px-3 lg:hidden">
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Trigger
          aria-label="منوی بخش‌ها"
          className="flex size-11 items-center justify-center rounded-md text-foreground outline-none transition-[transform,background-color] duration-200 ease-spring hover:bg-surface-2 focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-95"
        >
          <Menu className="size-[22px]" aria-hidden="true" />
        </DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogOverlay />
          <DialogPrimitive.Content className="fixed inset-y-0 right-0 z-50 flex w-[300px] max-w-[85vw] flex-col gap-5 overflow-y-auto rounded-l-[28px] border-s border-line-strong bg-surface px-4 pt-4 pb-[calc(16px+env(safe-area-inset-bottom))] outline-none duration-300 data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right">
            <DialogPrimitive.Title className="sr-only">بخش‌های مدیریت</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">یه بخش را باز کن.</DialogPrimitive.Description>
            <div className="flex items-center justify-between gap-2">
              <Brand onNavigate={close} />
              <DialogPrimitive.Close
                aria-label="بستن"
                className="flex size-9 items-center justify-center rounded-sm bg-surface-3 text-muted-foreground outline-none transition-[transform,color] duration-200 ease-spring hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 active:scale-95"
              >
                <X className="size-4" aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            <SectionNav active={section?.href} pillId="admin-drawer-pill" onNavigate={close} />
            <div className="mt-auto flex flex-col gap-4">
              <AccountBlock username={username} onNavigate={close} />
              {section && section.href !== "/admin" && !section.live && <DemoNote />}
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <Link href="/admin" aria-label="نمای کلی" className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
        <Winky className="size-8" />
      </Link>
      {/* the page names itself in its own heading; the bar just says where you are */}
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">پنل مدیریت</span>
    </header>
  );
}

/**
 * The admin frame. Phones: a sticky top bar with a menu (`MobileBar`) over one column.
 * Desktop (lg): a sidebar on the start side with the sections and a sliding pill on the open one.
 * The admin is the one place `lg:` is allowed: it's a work tool used at a desk.
 */
export function AdminShell({ username, children }: { username: string; children: React.ReactNode }) {
  const path = usePathname();
  const section = ADMIN_SECTIONS.findLast((s) => path === s.href || path.startsWith(`${s.href}/`));

  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-e border-line bg-surface px-4 py-6 lg:flex">
        <Brand />
        <SectionNav active={section?.href} pillId="admin-nav-pill" />
        <div className="mt-auto flex flex-col gap-4">
          <AccountBlock username={username} />
          {section && section.href !== "/admin" && !section.live && <DemoNote />}
        </div>
      </aside>
      <MobileBar username={username} section={section} />
      <main className="mx-auto flex w-full max-w-[430px] min-w-0 flex-col gap-[18px] px-5 pt-4 pb-24 lg:max-w-[1120px] lg:gap-6 lg:px-10 lg:pt-8">{children}</main>
      <SavedToast />
    </div>
  );
}
