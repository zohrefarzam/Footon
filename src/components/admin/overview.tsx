"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ChevronRight } from "lucide-react";

import { BoostBadge } from "@/components/footon/boost-badge";
import { Coin } from "@/components/footon/coin";
import { PitchMarkings } from "@/components/footon/pitch-markings";
import { PromoBanner } from "@/components/footon/promo-banner";
import { TeamCrest } from "@/components/footon/team-crest";
import { useAdmin } from "@/lib/admin/store";
import { formatCoins } from "@/lib/economy";
import { formatMinute, formatNumber } from "@/lib/format";
import { matches } from "@/lib/mock-data";
import { PREDICTION_LABELS } from "@/lib/predictions";
import { ADMIN_SECTIONS } from "./sections";
import { LogoutButton } from "./shell";

/** What each section holds right now, in a line or a small picture. Real values only: no figure the data doesn't have. */
function usePreviews(): Record<string, React.ReactNode> {
  const s = useAdmin();
  const shopOn = s.shop.filter((i) => i.enabled);
  const prices = shopOn.map((i) => i.price).filter((p) => p > 0);
  const popular = s.teams.filter((t) => t.popular);
  const newest = s.users.toSorted((a, b) => b.joined.localeCompare(a.joined))[0];
  const num = (n: number) => <span className="font-display text-[15px] font-bold text-foreground">{formatNumber(n)}</span>;
  return {
    "/admin/banners": (
      <span className="flex items-center gap-3">
        <span className="flex gap-1" aria-hidden="true">
          {s.banners.map((b) => (
            <span key={b.id} className="flex h-6 w-9 overflow-hidden rounded-[5px] border border-line-strong">
              <span className="flex-[3]" style={{ background: b.colors[0] }} />
              <span className="flex-[2]" style={{ background: b.colors[2] }} />
            </span>
          ))}
        </span>
        <span>{num(s.banners.length)} بنر روی خانه</span>
      </span>
    ),
    "/admin/predictions": (
      <span>
        {num(s.markets.filter((m) => m.enabled).length)} از {num(s.markets.length)} نوع روشن • {num(s.boosted.length)} بازی ۲ برابر
      </span>
    ),
    "/admin/shop": (
      <span className="flex items-center gap-1">
        {num(shopOn.length)} کالا
        {prices.length > 0 && (
          <>
            {" • "}
            <span className="font-display font-bold text-live">
              {formatCoins(Math.min(...prices))} تا {formatCoins(Math.max(...prices))}
            </span>
            <Coin className="size-3.5 text-[7px]" />
          </>
        )}
      </span>
    ),
    "/admin/missions": (
      <span>
        {num(s.quests.filter((q) => q.enabled).length)} مأموریت فعال • {num(s.quests.filter((q) => q.enabled && q.kind === "daily").length)} روزانه
      </span>
    ),
    "/admin/treasury": (
      <span className="flex items-center gap-1.5">
        ورودی لیگ‌ها
        {s.treasury.entryTiers.map((t, i) => (
          <span key={i} className="rounded-full bg-surface-3 px-2 py-0.5 font-display text-[13px] font-bold text-live">
            {formatCoins(t)}
          </span>
        ))}
      </span>
    ),
    "/admin/users": (
      <span>
        {num(s.users.length)} کاربر{newest && <> • تازه‌ترین: {newest.name}</>}
      </span>
    ),
    "/admin/teams": popular.length ? (
      <span className="flex items-center gap-2">
        <span className="flex" aria-hidden="true">
          {popular.slice(0, 6).map((t) => (
            <TeamCrest key={t.code} code={t.code} colors={t.colors} logo={t.logo} size="xs" className="-ms-1.5 first:ms-0" />
          ))}
        </span>
        {num(popular.length)} تیم محبوب
      </span>
    ) : (
      <span>هنوز هیچ تیمی محبوب علامت نخورده</span>
    ),
  };
}

/** The hero: the app as players see it now. The real banner carousel, the 2x matches, and which predictions stay open after kickoff. */
function LiveNow() {
  const banners = useAdmin((s) => s.banners);
  const boosted = useAdmin((s) => s.boosted);
  const markets = useAdmin((s) => s.markets);
  const big = matches.filter((m) => boosted.includes(m.id) && m.status === "upcoming");
  const late = markets.filter((m) => m.enabled && m.locksAtMinute > 0);

  return (
    <section aria-labelledby="now" className="floodlight relative isolate overflow-hidden rounded-[22px] border border-line-strong p-4 lg:p-7">
      <PitchMarkings variant="centre" corners className="-z-10" />
      <h2 id="now" className="text-[22px] font-bold lg:text-[32px]">
        امروز توی اپ
      </h2>
      <p className="mt-1 text-[13px] text-muted-foreground">همون چیزی که بازیکن‌ها الان می‌بینن.</p>

      <div className="mt-5 flex flex-col gap-6 lg:grid lg:grid-cols-[390px_minmax(0,1fr)] lg:gap-10">
        {/* the first banner whole, not the Home carousel: its edge-to-edge peek spills out of this column */}
        <div className="flex min-w-0 flex-col gap-2">
          {banners.length ? (
            <>
              <div inert>
                <PromoBanner promo={banners[0]} slot={1} />
              </div>
              <Link href="/admin/banners" className="group flex items-center gap-1 self-start rounded-sm text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60">
                {banners.length > 1 ? `اولین بنر خانه • ${formatNumber(banners.length - 1)} تای دیگه بعدش میان` : "تنها بنر خانه"}
                <ChevronRight className="size-3.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
              </Link>
            </>
          ) : (
            <p className="rounded-xl border border-dashed border-line-strong px-4 py-10 text-center text-sm text-muted-foreground">خانه الان بنری نداره.</p>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              بازی‌های ۲ برابر <BoostBadge />
            </h3>
            {big.length ? (
              <ul className="mt-2 divide-y divide-line rounded-xl border border-line bg-surface/80">
                {big.map((m) => (
                  <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                    <TeamCrest code={m.home.code} colors={m.home.colors} logo={m.home.logo} size="xs" />
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
                      {m.home.name} <span className="text-subtle">و</span> {m.away.name}
                    </span>
                    <TeamCrest code={m.away.code} colors={m.away.colors} logo={m.away.logo} size="xs" />
                    <span className="w-20 text-end text-xs text-muted-foreground">
                      {m.day ?? "امروز"} <span className="font-display text-sm font-bold text-foreground">{m.kickoff}</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">هیچ بازی‌ای ۲ برابر نیست.</p>
            )}
          </div>
          <div>
            <h3 className="text-[13px] font-medium text-muted-foreground">بعد از شروع بازی هم بازن</h3>
            <p className="mt-2 flex flex-wrap gap-2 text-sm">
              {late.length
                ? late.map((m) => (
                    <span key={m.type} className="rounded-full border border-line-strong bg-surface px-3 py-1">
                      {PREDICTION_LABELS[m.type]} تا <span className="font-display font-bold">{formatMinute(m.locksAtMinute)}</span>
                    </span>
                  ))
                : <span className="text-muted-foreground">هیچ‌کدوم: همه با شروع بازی قفل میشن.</span>}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function AdminOverview() {
  const previews = usePreviews();
  const reduce = useReducedMotion();
  const tiles = ADMIN_SECTIONS.filter((s) => s.href !== "/admin");

  return (
    <>
      {/* desktop: the sidebar already names the page, so the hero leads */}
      <header className="flex items-center justify-between gap-3 lg:contents">
        <h1 className="text-[22px] font-bold lg:sr-only">پنل مدیریت</h1>
        <LogoutButton className="-me-3 lg:hidden" />
      </header>
      <LiveNow />
      {/* one entrance for the whole board, then it stays still */}
      <motion.ul
        aria-label="بخش‌ها"
        className="grid gap-3 lg:grid-cols-3 lg:gap-4 lg:[&>li:last-child:nth-child(3n+1)]:col-span-3"
        initial={reduce ? false : "hidden"}
        animate="shown"
        variants={{ shown: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }}
      >
        {tiles.map(({ href, icon: Icon, title, note }) => (
          <motion.li
            key={href}
            variants={{ hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 380, damping: 30 } } }}
          >
            <Link
              href={href}
              className="group flex h-full flex-col gap-3 rounded-xl border border-line bg-surface p-4 outline-none transition-[border-color,transform] duration-200 ease-spring hover:border-line-strong active:scale-[0.98] focus-visible:ring-[3px] focus-visible:ring-ring/60 lg:p-5"
            >
              <span className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-3 text-muted-foreground transition-colors group-hover:text-foreground" aria-hidden="true">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{note}</span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
              </span>
              <span className="mt-auto border-t border-line pt-3 text-[13px] text-muted-foreground">{previews[href]}</span>
            </Link>
          </motion.li>
        ))}
      </motion.ul>
      <p className="flex gap-2 rounded-md border border-dashed border-line-strong bg-dots p-3 text-xs leading-relaxed text-muted-foreground lg:hidden">
        فعلاً روی دادهٔ آزمایشیه: تغییرها تا رفرش می‌مونن و به بازیکن‌ها نمی‌رسن.
      </p>
    </>
  );
}
