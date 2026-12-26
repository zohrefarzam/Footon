"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { Check, Link2 } from "lucide-react";
import { useRouter } from "next/navigation";

import { Coin } from "@/components/footon/coin";
import { FriendPicker } from "@/components/footon/friend-picker";
import { MatchPicker } from "@/components/footon/match-picker";
import {
  InviteTicket,
  type TicketData,
} from "@/components/footon/invite-ticket";
import { Button } from "@/components/ui/button";
import { Card, CardRow } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { COSTS, ENTRY_TIERS, challengePot } from "@/lib/economy";
import { league, friends as mockFriends, type Match } from "@/lib/mock-data";
import { useProgress } from "@/lib/gamification/queries";
import { useFriends } from "@/lib/profile/api";
import { INVITE_BATCH, inviteFriendsToChallenge, useCreateChallenge, type MadeChallenge } from "@/lib/slips/challenges";
import { errorText } from "@/lib/api/problem";
import { showToast } from "@/lib/toast";
import { formatNumber, formatSigned, matchup } from "@/lib/format";

/** Friends in the pot preview; with you that's the pool size the form's payout line shows. */
const SLOTS = 3;
const fmt = formatNumber;
const MODES = [
  {
    id: "system",
    label: "سؤال‌های زندهٔ لاکی فن",
    desc: "خودمون وسط بازی می‌پرسیم",
  },
  {
    id: "friends",
    label: "سؤال‌های دوستان",
    desc: "هر کسی توی لیگ می‌تونه بپرسه",
  },
  {
    id: "pre",
    label: "پیش‌بینی پیش از بازی",
    desc: "نتیجه و گلزن‌ها قبل از شروع",
  },
] as const;

/**
 * Create a friends' league: name, entry per match (the coin table), modes.
 * Creating costs coins on top of your own first entry. If you're short, the
 * button says so and points to ways to earn; it never offers a purchase.
 */
export function CreateLeagueForm(props: { balance: number; matchId?: string }) {
  const { bfcacheId } = useRouter();
  const [visit, setVisit] = useState(0);
  // cacheComponents hides a left route in <Activity> with its state kept: start every visit blank, back/forward included
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <CreateLeagueFormBody key={`${bfcacheId}-${visit}`} {...props} />;
}

function CreateLeagueFormBody({
  balance: mockBalance,
  matchId,
}: {
  balance: number;
  matchId?: string;
}) {
  // with a backend the league is really created (on a match you pick) and its invite code and link are the server's
  const live = !!process.env.NEXT_PUBLIC_GAMIFICATION_API;
  const router = useRouter();
  const createChallenge = useCreateChallenge();
  const friendsQuery = useFriends(live);
  const progress = useProgress().data?.coins.free;
  const balance = live ? (progress ?? 0) : mockBalance;
  const [picked, setPicked] = useState<Match | null>(null);
  const [made, setMade] = useState<MadeChallenge | null>(null);
  const [inviteIds, setInviteIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState(live ? "" : league.name);
  const [stakeIndex, setStakeIndex] = useState(1);
  const entry = ENTRY_TIERS[stakeIndex];
  const pot = challengePot(entry, SLOTS + 1);
  // on the backend creating costs only your own entry (it goes into the pot); the mock keeps the old creation fee
  const cost = live ? entry : COSTS.createLeague + entry;
  const short = cost - balance;
  const [modes, setModes] = useState<Record<string, boolean>>({
    system: true,
    friends: true,
    pre: false,
  });
  const [copied, setCopied] = useState(false);

  const ticket: TicketData = {
    name: made?.name ?? name,
    code: live ? (made?.code ?? "") : league.code,
    link: live ? (made?.link ?? "") : league.link,
    match: picked
      ? `${matchup(picked.home.name, picked.away.name)} • ${picked.kickoff}`
      : live
        ? "یه بازی انتخاب کن"
        : `${matchup("لیورپول", "منچسترسیتی")} • امشب ۲۱:۰۰`,
    entry: made?.entry ?? entry,
    // the backend has no modes: the ticket only lists them on the mock
    modes: live
      ? undefined
      : MODES.filter((m) => modes[m.id]).map((m) => m.label),
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(
        `https://${live ? made?.link : league.link}`,
      );
    } catch {
      /* clipboard can be blocked; still show feedback */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const create = async () => {
    if (!picked) return;
    setCreating(true);
    try {
      const first = inviteIds.slice(0, INVITE_BATCH);
      const rest = inviteIds.slice(INVITE_BATCH);
      const next = await createChallenge({
        matchId: picked.id,
        name: name.trim(),
        entry,
        ...(first.length > 0 ? { userIds: first } : {}),
      });
      setMade(next);
      if (live && rest.length > 0) {
        try {
          await inviteFriendsToChallenge(next.id, rest);
        } catch {
          showToast("چالش ساخته شد، ولی دعوت دوستات نفرستاد شد. با لینک چالش دعوتشون کن.");
        }
      }
    } catch (e) {
      showToast(errorText(e));
    } finally {
      setCreating(false);
    }
  };
  const canCreate = !!picked && name.trim().length > 0 && !creating;

  return (
    <>
      {!made && (
        <MatchPicker
          value={picked?.id ?? null}
          onChange={setPicked}
          matchId={matchId}
        />
      )}

      {/* who it's for: name and who to banter with sit together before the money */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="league-name">نام لیگ</Label>
          <div className="relative">
            <Input
              id="league-name"
              value={name}
              maxLength={20}
              onChange={(e) => setName(e.target.value)}
              className="pe-14"
            />
            <span className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-subtle">
              {fmt(name.length)}/{fmt(20)}
            </span>
          </div>
        </div>

        {!made && (
          <FriendPicker
            friends={live ? (friendsQuery.data ?? []) : mockFriends}
            selected={inviteIds}
            onChange={setInviteIds}
            loading={live && friendsQuery.isPending}
            error={live && friendsQuery.isError}
            onRetry={() => void friendsQuery.refetch()}
          />
        )}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <Label id="stake-label">ورودی هر بازی</Label>
          <span className="text-xs text-muted-foreground">
            هر بازیکن، به صندوق
          </span>
        </div>
        <Slider
          aria-labelledby="stake-label"
          min={0}
          max={ENTRY_TIERS.length - 1}
          step={1}
          value={[stakeIndex]}
          onValueChange={([v]) => setStakeIndex(v)}
          className="px-3"
        />
        <div
          className="flex justify-between px-1 font-display text-[15px] font-bold"
          aria-hidden="true"
        >
          {ENTRY_TIERS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStakeIndex(i)}
              className={
                i === stakeIndex ? "text-foreground" : "text-muted-foreground"
              }
            >
              {fmt(s)}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          با {fmt(SLOTS + 1)} نفر صندوق{" "}
          <span className="font-display text-sm font-bold text-live">
            {fmt(pot)}
          </span>{" "}
          میشه و یه نفر همه‌اش را می‌بره. برنده را امتیاز تعیین می‌کنه؛ خود
          پیش‌بینی‌ها سکه نمی‌خوان.
        </p>
      </div>

      {!live && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted-foreground">
            سر چی پیش‌بینی می‌کنید؟
          </span>
          <Card className="overflow-hidden rounded-lg">
            {MODES.map((m) => (
              <CardRow key={m.id} className="py-3.5">
                <label
                  htmlFor={`mode-${m.id}`}
                  className="flex-1 cursor-pointer"
                >
                  <span className="block text-[15px] font-semibold">
                    {m.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {m.desc}
                  </span>
                </label>
                <Switch
                  id={`mode-${m.id}`}
                  checked={modes[m.id]}
                  onCheckedChange={(v) =>
                    setModes((prev) => ({ ...prev, [m.id]: v }))
                  }
                />
              </CardRow>
            ))}
          </Card>
        </div>
      )}

      {!live && (
        <p className="flex items-center gap-2.5 text-[13px] text-muted-foreground">
          <Coin className="size-[18px] text-[9px]" />
          <span>
            <span className="font-semibold text-live">
              {formatSigned(1500)}
            </span>{" "}
            برای هر دوستی که اولین بازی‌اش را تا آخر بازی کنه
          </span>
        </p>
      )}

      {/* the invite as it will go out, drawn from everything above: it comes last, so the form reads top to bottom into it */}
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium text-muted-foreground">
          پیش‌نمایش دعوت
        </span>
        <InviteTicket t={ticket} created={!!made} />
      </div>

      <div className="flex-1" />

      <div className="flex flex-col gap-2.5">
        <div className="flex gap-2">
          {(!live || made) && (
            <Button
              variant="secondary"
              size="lg"
              onClick={copy}
              aria-live="polite"
            >
              {copied ? <Check /> : <Link2 />}
              {copied ? "کپی شد" : "کپی"}
            </Button>
          )}
          {made ? (
            <Button
              size="lg"
              className="min-w-0 flex-1"
              onClick={() => router.push(`/challenges/${made.id}`)}
            >
              باز کردن چالش
            </Button>
          ) : short > 0 ? (
            <Button size="lg" className="min-w-0 flex-1" disabled>
              {fmt(short)} سکه کم داری
            </Button>
          ) : live ? (
            <Button
              size="lg"
              className="min-w-0 flex-1 justify-between ps-5 pe-4"
              disabled={!canCreate}
              onClick={create}
            >
              <span>{creating ? "صبر کن…" : "بساز"}</span>
              <span className="flex items-center gap-1 font-display text-base font-bold">
                {fmt(cost)}
                <Coin className="size-4 text-[8px]" />
                <span className="sr-only">سکه</span>
              </span>
            </Button>
          ) : (
            <Button
              asChild
              size="lg"
              className="min-w-0 flex-1 justify-between ps-5 pe-4"
            >
              <Link href="/play">
                <span>
                  بساز<span className="max-[359px]:hidden"> و بفرست</span>
                </span>
                <span className="flex items-center gap-1 font-display text-base font-bold">
                  {fmt(cost)}
                  <Coin className="size-4 text-[8px]" />
                  <span className="sr-only">سکه</span>
                </span>
              </Link>
            </Button>
          )}
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {short > 0 ? (
            <>
              با جایزه‌های جدول رایگان و مأموریت‌ها سکه‌ات دوباره پر میشه.{" "}
              <Link
                href="/wallet"
                className="font-semibold text-foreground underline underline-offset-3"
              >
                راه‌های گرفتن سکه
              </Link>
            </>
          ) : (
            <>
              {live
                ? `ساختنش هزینه‌ای نداره؛ فقط ورودی خودت، ${fmt(entry)}، میره تو صندوق`
                : `${fmt(COSTS.createLeague)} برای ساختن + ${fmt(entry)} ورودی خودت`}{" "}
              • موجودی {fmt(balance)}
            </>
          )}
        </p>
      </div>
    </>
  );
}
