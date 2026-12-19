import Link from "next/link";
import { ShoppingBag } from "lucide-react";

import { AppShell } from "@/components/footon/app-shell";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { WalletBalance } from "@/components/footon/wallet-balance";
import { WalletLive, WalletSections } from "@/components/footon/wallet-sections";
import { Button } from "@/components/ui/button";
import { coinActivity, earnWays, profile, starter, wallet, weekly } from "@/lib/mock-data";
import { formatNumber } from "@/lib/format";

/**
 * Wallet: what you have, how to earn more, and where it went. Points, coins
 * and prizes are shown side by side once so nobody mixes them up; the shop is
 * one quiet button in the header, never pushed after a loss or a low balance.
 */
export default function WalletPage() {
  return (
    <AppShell>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[22px] leading-tight font-bold">کیف پول</h1>
        <Button asChild variant="secondary" size="sm" className="h-10 rounded-sm px-3.5">
          <Link href="/shop">
            <ShoppingBag aria-hidden="true" />
            فروشگاه
          </Link>
        </Button>
      </header>

      <section aria-labelledby="balance-title" className="relative isolate overflow-hidden rounded-2xl border border-line-raised bg-surface floodlight">
        <PitchMarkings variant="none" corners className="-z-10" />
        <WalletBalance fallback={wallet.coins} />
        <dl className="grid grid-cols-2 border-t border-line bg-background/40">
          <div className="flex flex-col gap-1.5 px-5 py-3.5">
            <dt className="text-xs text-muted-foreground">امتیاز</dt>
            <dd className="font-display text-[22px] leading-none font-bold">{formatNumber(profile.points)}</dd>
            <dd className="text-xs text-muted-foreground">فقط از پیش‌بینی درست</dd>
          </div>
          <div className="flex flex-col gap-1.5 border-s border-line px-5 py-3.5">
            <dt className="text-xs text-muted-foreground">جایزه</dt>
            <dd className="font-display text-[22px] leading-none font-bold">هفتگی</dd>
            <dd className="text-xs text-muted-foreground">از حامی‌ها، به رتبه‌های بالا</dd>
          </div>
        </dl>
      </section>

      {process.env.NEXT_PUBLIC_GAMIFICATION_API ? (
        <WalletLive />
      ) : (
        <WalletSections starter={starter} weekly={{ mission: weekly.mission, caps: weekly.caps }} earnWays={earnWays} activity={coinActivity} />
      )}

      <p className="px-4 text-center text-xs text-muted-foreground text-balance">
        سکه نقد نمیشه و نمیشه برای دوستات بفرستی‌اش. با خرید سکه هم هیچ‌وقت امتیاز، رتبه یا جایزه نمی‌خری.
      </p>
    </AppShell>
  );
}
