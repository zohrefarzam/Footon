"use client";

import { AlertTriangle, Flame, Gift, Target, Trophy, type LucideIcon } from "lucide-react";

import { Coin } from "@/components/footon/coin";
import { Card } from "@/components/ui/card";
import { useAdmin, type Treasury } from "@/lib/admin/store";
import { SPLIT, SPLIT_FROM, formatCoins } from "@/lib/economy";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AdminPage, NumberField } from "./kit";

const MEDALS = [
  { label: "اول", className: "bg-gold text-gold-foreground" },
  { label: "دوم", className: "bg-silver text-background" },
  { label: "سوم", className: "bg-bronze text-background" },
];

/** An amber coin figure for the worked examples. */
function Coins({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-display font-bold text-live">
      {formatCoins(value)}
      <Coin className="size-3.5 text-[7px]" />
    </span>
  );
}

/** One group of rules: what it controls, its fields, then a live worked example and any contradiction in the numbers. */
function Rule({ icon: Icon, title, note, example, warning, children }: { icon: LucideIcon; title: string; note: string; example?: React.ReactNode; warning?: string | false; children: React.ReactNode }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden">
      <header className="flex items-start gap-3 px-4 pt-4">
        <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-3">
          <Icon className="size-4" />
        </span>
        <span className="min-w-0">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>
        </span>
      </header>
      <div className="flex flex-col gap-3 p-4">{children}</div>
      {warning && (
        <p role="status" className="mx-4 mb-3 flex items-center gap-2 text-xs text-live">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          {warning}
        </p>
      )}
      {example && (
        <div aria-live="polite" className="mt-auto border-t border-line bg-surface-2 px-4 py-3 text-[13px] leading-relaxed text-muted-foreground">
          <span className="me-1.5 text-xs font-semibold text-foreground">نمونه:</span>
          {example}
        </div>
      )}
    </Card>
  );
}

/** The coin rules (the numbers in `lib/economy.ts`). Circulation and burn totals need the backend's ledger, so none are shown. */
export function TreasuryAdmin() {
  const t = useAdmin((s) => s.treasury);
  const set = useAdmin((s) => s.set);
  const put = <K extends keyof Treasury>(k: K, v: Treasury[K]) => set("treasury", { ...t, [k]: v });
  const at = (list: number[], i: number, v: number) => list.map((x, j) => (j === i ? v : x));

  // the top tier with SPLIT_FROM players: the pool, the burn, then the 70/30 split
  const top = Math.max(...t.entryTiers);
  const pool = top * SPLIT_FROM;
  const burned = Math.round((pool * t.poolBurnPercent) / 100);
  const first = Math.floor((pool - burned) * SPLIT[0]);
  const second = pool - burned - first;
  const tiersRise = t.entryTiers.every((v, i) => i === 0 || v > t.entryTiers[i - 1]);
  const rewardsFall = t.freeTableRewards.every((v, i) => i === 0 || v <= t.freeTableRewards[i - 1]);
  const topReward = t.freeTableRewards[0] ?? 0;

  return (
    <AdminPage title="خزانه‌داری" note="قانون‌های سکه. امتیاز و رتبه از این‌ها جدان.">
      <div className="grid gap-[18px] lg:grid-cols-2 lg:gap-6">
        <Rule icon={Gift} title="سکهٔ شروع" note="کل سکهٔ هفتهٔ اول؛ مأموریت به مأموریت میاد، نه یکجا." example={<>بازیکن تازه در هفتهٔ اول روی هم <Coins value={t.starterTotal} /> می‌گیره.</>}>
          <NumberField label="سکهٔ هفتهٔ اول" suffix="سکه" value={t.starterTotal} onChange={(v) => put("starterTotal", v)} />
        </Rule>

        <Rule
          icon={Target}
          title="برد پیش‌بینی"
          note="پیش‌بینی درست شرطش را چند برابر برمی‌گردونه. امتیاز جداست و فقط رتبه را می‌سازه."
          example={
            <>
              شرط <Coins value={100} /> درست دربیاد: <Coins value={100 * t.payoutMultiplier} />، روی بازی بزرگ <Coins value={100 * t.payoutMultiplier * t.boostMultiplier} />، و{" "}
              <span className="font-display font-bold text-foreground">{formatNumber(t.pointsPerRightCall)}</span> امتیاز.
            </>
          }
        >
          <div className="grid grid-cols-2 gap-2">
            <NumberField label="ضریب برد" suffix="×" value={t.payoutMultiplier} onChange={(v) => put("payoutMultiplier", Math.max(1, v))} />
            <NumberField label="ضریب بازی بزرگ" suffix="×" value={t.boostMultiplier} onChange={(v) => put("boostMultiplier", Math.max(1, v))} />
          </div>
          <NumberField label="امتیاز هر پیش‌بینی درست" suffix="امتیاز" value={t.pointsPerRightCall} onChange={(v) => put("pointsPerRightCall", v)} />
        </Rule>

        <Rule
          icon={Flame}
          title="لیگ‌های سکه‌ای"
          note={`سازنده یکی از این سه ورودی را انتخاب می‌کنه؛ بالاترین، سقفه. از هر استخر یه درصد می‌سوزه. از ${formatNumber(SPLIT_FROM)} نفر به بالا استخر ۷۰/۳۰ تقسیم میشه.`}
          warning={!tiersRise && "ورودی‌ها باید از راست به چپ بزرگ‌تر بشن."}
          example={
            <>
              {formatNumber(SPLIT_FROM)} نفر با ورودی <Coins value={top} />: استخر <Coins value={pool} />، می‌سوزه <Coins value={burned} />، اول <Coins value={first} /> و دوم <Coins value={second} /> می‌بره.
            </>
          }
        >
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">سه پلهٔ ورودی</legend>
            <div className="grid grid-cols-3 gap-2">
              {t.entryTiers.map((v, i) => (
                <NumberField key={i} label={`پلهٔ ${formatNumber(i + 1)}`} labelClassName="sr-only" suffix="سکه" value={v} onChange={(x) => put("entryTiers", at(t.entryTiers, i, x))} />
              ))}
            </div>
          </fieldset>
          <NumberField label="سوختن از هر استخر" suffix="٪" value={t.poolBurnPercent} onChange={(v) => put("poolBurnPercent", Math.min(v, 100))} />
        </Rule>

        <Rule
          icon={Trophy}
          title="جدول رایگان"
          note="هر بازی بازه و ورودی نداره. سه نفر اول سکه می‌گیرن، تا سقف هفتگی هر نفر."
          warning={(!rewardsFall && "جایزهٔ اول باید از دوم و دوم از سوم کمتر نباشه.") || (t.freeTableWeeklyCap < topReward && "سقف هفتگی از جایزهٔ اول کمتره؛ هیچ‌کس جایزهٔ کامل نمی‌گیره.")}
          example={
            topReward > 0 && (
              <>
                با سقف <Coins value={t.freeTableWeeklyCap} />، هر نفر هفته‌ای تا <span className="font-display font-bold text-foreground">{formatNumber(Math.floor(t.freeTableWeeklyCap / topReward))}</span> بار جایزهٔ اول کامل می‌گیره.
              </>
            )
          }
        >
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium text-muted-foreground">جایزهٔ هر بازی</legend>
            <div className="grid grid-cols-3 gap-2">
              {t.freeTableRewards.map((v, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <span aria-hidden="true" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className={cn("flex size-5 items-center justify-center rounded-full font-display text-[11px] font-bold", MEDALS[i]?.className)}>{formatNumber(i + 1)}</span>
                    {MEDALS[i]?.label}
                  </span>
                  <NumberField label={`جایزهٔ نفر ${MEDALS[i]?.label}`} labelClassName="sr-only" suffix="سکه" value={v} onChange={(x) => put("freeTableRewards", at(t.freeTableRewards, i, x))} />
                </div>
              ))}
            </div>
          </fieldset>
          <NumberField label="سقف هفتگی هر نفر" suffix="سکه" value={t.freeTableWeeklyCap} onChange={(v) => put("freeTableWeeklyCap", v)} />
        </Rule>
      </div>
    </AdminPage>
  );
}
