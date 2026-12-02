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

function Field({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-[13px] font-medium text-muted-foreground">
        {label}
      </Label>
      <Input id={id} type="password" dir="ltr" autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} className="h-12 text-start" />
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

  const missing =
    !current || !next ? null : next !== again ? "دو رمز تازه یکی نیستن." : next === current ? "رمز تازه با رمز فعلی فرق داشته باشه." : null;
  const ready = !!current && !!next && !missing;
  const error = change.error instanceof AdminApiError && change.error.code === "bad_request" ? "رمز فعلی درست نیست، یا سرور رمز تازه را قبول نکرد." : change.error ? adminErrorText(change.error) : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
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
      <Field label={forced ? "رمز موقت" : "رمز فعلی"} value={current} onChange={setCurrent} autoComplete="current-password" />
      <Field label="رمز تازه" value={next} onChange={setNext} autoComplete="new-password" />
      <Field label="دوباره رمز تازه" value={again} onChange={setAgain} autoComplete="new-password" />
      <p aria-live="polite" className="min-h-4 text-xs text-muted-foreground">
        {error ? <span className="text-loss">{error}</span> : missing}
      </p>
      <Button type="submit" size="lg" disabled={!ready || change.isPending}>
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
