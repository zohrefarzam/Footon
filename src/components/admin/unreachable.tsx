"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, Loader2, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LogoutButton } from "./shell";

/** The backend didn't answer the session check: say so and retry, instead of pretending you're signed out. */
export function AdminUnreachable() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <div className="flex w-full max-w-[400px] flex-col items-center gap-3 rounded-2xl border border-dashed border-line-strong bg-dots p-8 text-center">
        <CloudOff className="size-6 text-muted-foreground" aria-hidden="true" />
        <h1 className="text-[19px] font-bold">سرور جواب نمیده</h1>
        <p className="text-[13px] text-muted-foreground">هنوز وارد حسابت هستی، ولی پنل نتونست با سرور حرف بزنه. چند لحظهٔ دیگه دوباره امتحان کن.</p>
        <Button className="mt-2 w-full" disabled={pending} onClick={() => start(() => router.refresh())}>
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RotateCw aria-hidden="true" />}
          {pending ? "صبر کن…" : "دوباره امتحان کن"}
        </Button>
        <LogoutButton className="justify-center" />
      </div>
    </main>
  );
}
