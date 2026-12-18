"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminApiError, adminErrorText } from "@/lib/admin/api";
import { useChangePassword, useSignOutOn401 } from "@/lib/admin/queries";
import { LogoutButton } from "./shell";

function Field({
  label,
  value,
  onChange,
  onBlur,
  autoComplete,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  autoComplete: string;
  error?: string | null;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input
        id={id}
        type="password"
        dir="ltr"
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        className="h-12 text-start"
      />
      {error && (
        <p id={errorId} className="text-xs text-loss">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Change the signed-in admin's password. `forced`: a temporary one from the server (new account or a reset);
 * the panel stays shut until it's changed, so the only way out is signing out.
 */
export function AdminPassword({ username, forced }: { username: string; forced: boolean }) {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const change = useChangePassword();
  useSignOutOn401(change.error);

  // which fields the admin has left (or tried to submit), so a field isn't flagged while it's still being typed
  const [touched, setTouched] = useState({ current: false, next: false, again: false });
  const touch = (k: keyof typeof touched) => setTouched((t) => ({ ...t, [k]: true }));

  const errors = {
    current: !current ? "رمز فعلی را بنویس." : null,
    next: !next ? "رمز تازه را بنویس." : current && next === current ? "رمز تازه با رمز فعلی فرق داشته باشه." : null,
    again: !again ? "رمز تازه را دوباره بنویس." : next !== again ? "دو رمز تازه یکی نیستن." : null,
  };
  // "same as current" and "don't match" show as soon as they're true (once the confirm is as long as the new one);
  // "empty" waits until the field is left or the form is sent
  const shown = {
    current: touched.current ? errors.current : null,
    next: next ? errors.next : touched.next ? errors.next : null,
    again: again && (touched.again || again.length >= next.length) ? errors.again : touched.again ? errors.again : null,
  };
  const ready = !errors.current && !errors.next && !errors.again;
  // a 400 with the backend's reason (e.g. a password rule) shows that reason; a bare 400 is most likely the current password
  const error = change.error instanceof AdminApiError && change.error.code === "bad_request" && !change.error.detail ?"رمز فعلی درست نیست، یا سرور رمز تازه را قبول نکرد." : change.error ? adminErrorText(change.error) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ current: true, next: true, again: true });
    if (!ready) return;
    change.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          router.replace("/admin");
          router.refresh();
        },
        onError: () => setCurrent(""),
      },
    );
  };

  return (
    <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
      <span className="flex size-11 items-center justify-center rounded-md bg-surface-3 text-muted-foreground" aria-hidden="true">
        <KeyRound className="size-5" />
      </span>
      <div>
        <h1 className="text-[22px] font-bold">{forced ? "اول رمزت را عوض کن" : "عوض کردن رمز"}</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          {forced ? "با یه رمز موقت وارد شدی. یه رمز تازه بذار تا پنل باز بشه." : "رمز فعلی و رمز تازه را بنویس."}{" "}
          <bdi lang="en" dir="ltr" className="font-mono text-foreground">
            {username}
          </bdi>
        </p>
      </div>
      <input type="text" autoComplete="username" value={username} readOnly hidden />
      <Field label={forced ? "رمز موقت" : "رمز فعلی"} value={current} onChange={setCurrent} onBlur={() => touch("current")} autoComplete="current-password" error={shown.current} />
      <Field label="رمز تازه" value={next} onChange={setNext} onBlur={() => touch("next")} autoComplete="new-password" error={shown.next} />
      <Field label="دوباره رمز تازه" value={again} onChange={setAgain} onBlur={() => touch("again")} autoComplete="new-password" error={shown.again} />
      <p aria-live="polite" className="min-h-4 text-xs text-loss">
        {error}
      </p>
      <Button type="submit" size="lg" disabled={change.isPending}>
        {change.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {change.isPending ? "صبر کن…" : "ذخیرهٔ رمز تازه"}
      </Button>
      {forced ? (
        <LogoutButton className="justify-center" />
      ) : (
        <Button asChild variant="ghost">
          <Link href="/admin">برگشت به پنل</Link>
        </Button>
      )}
    </form>
  );
}
