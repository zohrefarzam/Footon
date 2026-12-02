"use client";

import { useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { PitchMarkings } from "@/components/footon/pitch-markings";
import { Winky } from "@/components/footon/winky";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { ADMIN_SECTIONS } from "./sections";

const ERRORS: Record<number, string> = {
  401: "نام کاربری یا رمز درست نیست.",
  502: "سرور جواب نداد. چند لحظهٔ دیگه دوباره امتحان کن.",
};

/** A labelled input with a start icon and an optional end slot (the show-password eye). */
function Field({
  label,
  icon: Icon,
  end,
  invalid,
  ...input
}: {
  label: string;
  icon: LucideIcon;
  end?: React.ReactNode;
  invalid?: boolean;
} & React.ComponentProps<"input">) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label
        htmlFor={id}
        className="text-[13px] font-medium text-muted-foreground"
      >
        {label}
      </Label>
      <div className="relative">
        <Icon
          className={cn(
            "pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground",
            invalid && "text-loss",
          )}
          aria-hidden="true"
        />
        <Input
          id={id}
          dir="ltr"
          aria-invalid={invalid}
          className={cn("h-12 ps-11 text-start", end && "pe-12")}
          {...input}
        />
        {end}
      </div>
    </div>
  );
}

/** Username + password; the server checks them and keeps the session in an httpOnly cookie. */
export function AdminLogin() {
  const router = useRouter();
  const next = useSearchParams().get("next");
  // only a page of the panel, never another site
  const after =
    next?.startsWith("/admin/") && !next.startsWith("/admin/login")
      ? next
      : "/admin";
  const reduce = useReducedMotion();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password }),
    }).catch(() => null);
    if (res?.ok) {
      // a temporary password (new admin, or a reset) has to be changed before the panel opens
      const { mustChangePassword } = (await res.json().catch(() => ({}))) as { mustChangePassword?: boolean };
      router.replace(mustChangePassword ? "/admin/password" : after);
      router.refresh();
      return;
    }
    setError(
      ERRORS[res?.status ?? 0] ??
        "وصل نشد. اینترنت را چک کن و دوباره امتحان کن.",
    );
    setPassword("");
    setBusy(false);
  };

  return (
    <div className="grid w-full max-w-[400px] overflow-hidden rounded-2xl border border-line bg-surface lg:max-w-[880px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* the brand side: Winky on the centre spot of a floodlit pitch, the one hero canvas on this screen */}
      <div className="relative isolate flex flex-col gap-5 overflow-hidden border-b border-line bg-pitch floodlight p-6 lg:min-h-[580px] lg:border-e lg:border-b-0 lg:p-10">
        <PitchMarkings variant="centre" corners className="-z-10" />
        {/* the halfway line, so the centre circle reads as a real pitch */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-1/2 -z-10 hidden h-px bg-pitch-line lg:block"
        />

        <div className="flex items-center justify-between gap-3">
          <span className="text-[15px] font-bold">لاکی فن</span>
          <span className="flex h-7 items-center gap-1.5 rounded-full border border-line-strong bg-background/70 px-2.5 text-xs font-semibold text-muted-foreground">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            فقط تیم لاکی فن
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center py-2 lg:py-0">
          <motion.div
            initial={reduce ? false : { y: -40, opacity: 0, rotate: -8 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 16 }}
            className="relative"
          >
            <Winky className="relative size-24 lg:size-44" />
            {/* its shadow on the grass */}
            <span
              aria-hidden="true"
              className="absolute inset-x-[18%] -bottom-2 -z-10 h-3 rounded-[50%] bg-background/70 lg:-bottom-3 lg:h-4"
            />
          </motion.div>
        </div>

        <div className="flex flex-col gap-1.5 text-center lg:gap-2">
          <p className="font-display text-[26px] font-bold leading-tight lg:text-[36px]">
            اتاق کنترل بازی
          </p>
          <p className="mx-auto max-w-[34ch] text-[13px] text-muted-foreground lg:text-sm">
            هر چیزی که بازیکن‌ها توی اپ می‌بینن از همین‌جا تنظیم میشه.
          </p>
        </div>

        {/* what is inside, as a row of discs (desktop only: phones keep the form close) */}
        <ul
          aria-label="بخش‌های پنل"
          className="hidden justify-center gap-2 lg:flex"
        >
          {ADMIN_SECTIONS.filter((s) => s.href !== "/admin").map(
            ({ href, icon: Icon, title }) => (
              <li
                key={href}
                title={title}
                className="flex size-10 items-center justify-center rounded-full border border-line-strong bg-surface-2 text-muted-foreground"
              >
                <Icon className="size-[18px]" aria-hidden="true" />
                <span className="sr-only">{title}</span>
              </li>
            ),
          )}
        </ul>
      </div>

      <form
        onSubmit={submit}
        className="flex flex-col gap-5 p-6 lg:justify-center lg:p-10"
      >
        <div>
          <h1 className="text-[22px] font-bold">ورود</h1>
          <p className="text-[13px] text-muted-foreground">
            با حساب مدیریت وارد شو.
          </p>
        </div>

        <Field
          label="نام کاربری"
          icon={UserRound}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          invalid={!!error}
          aria-describedby="admin-login-error"
          disabled={busy}
          required
          autoFocus
        />
        <Field
          label="رمز"
          icon={LockKeyhole}
          type={show ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))}
          invalid={!!error}
          aria-describedby="admin-login-error admin-login-caps"
          disabled={busy}
          required
          end={
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "پنهان کردن رمز" : "نشان دادن رمز"}
              aria-pressed={show}
              className="absolute end-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-surface-3 focus-visible:ring-[3px] focus-visible:ring-ring/60"
            >
              {show ? (
                <EyeOff className="size-[18px]" aria-hidden="true" />
              ) : (
                <Eye className="size-[18px]" aria-hidden="true" />
              )}
            </button>
          }
        />

        <div className="-mt-2 flex min-h-5 flex-col gap-1 text-[13px]">
          <p id="admin-login-error" role="alert" className="text-loss">
            {error}
          </p>
          <p id="admin-login-caps" aria-live="polite" className="text-live">
            {caps && (
              <>
                <bdi lang="en" dir="ltr">
                  Caps Lock
                </bdi>{" "}
                روشنه.
              </>
            )}
          </p>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={busy || !username.trim() || !password}
        >
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          {busy ? "صبر کن…" : "ورود به پنل"}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          نشست تا ۱۲ ساعت می‌مونه.
        </p>
      </form>
    </div>
  );
}
