"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

/**
 * Logging out is rare, so it hides behind the account (the avatar on the profile
 * card): the trigger comes in as `children`, the confirmation asks first. In the
 * confirmation the one lime thing is the action you came for; staying is the soft way out.
 */
export function LogoutDialog({ children }: { /** The element that opens it (a button). */ children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const out = async () => {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    queryClient.clear();
    router.replace("/login");
  };

  return (
    <>
      {/* a busy dialog stays open: the page is about to change under it */}
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent variant="center">
          <span className="flex size-12 items-center justify-center rounded-[14px] bg-surface-3 text-muted-foreground" aria-hidden="true">
            <LogOut className="size-6 rtl:-scale-x-100" strokeWidth={1.8} />
          </span>
          <div className="flex flex-col gap-1.5">
            <DialogTitle>از حساب خارج بشی؟</DialogTitle>
            <DialogDescription>هر وقت خواستی با همین شماره دوباره وارد میشی و همه‌چیز سر جاشه.</DialogDescription>
          </div>
          <div className="flex flex-col gap-2">
            <Button type="button" size="lg" onClick={out} disabled={busy}>
              {busy ? "صبر کن…" : "خروج"}
            </Button>
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={busy}>
                می‌مونم
              </Button>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
