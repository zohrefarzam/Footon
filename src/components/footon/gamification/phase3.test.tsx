import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { celebrations } from "@/lib/gamification/celebrations/store";
import { defaultFlags, mockConfig } from "@/lib/gamification/config";
import { formatTimeLeft } from "@/lib/gamification/format";
import { copy } from "@/lib/gamification/strings";
import { applyReward, gamificationKeys } from "@/lib/gamification/queries";
import type { UserProgress, WalletMissions } from "@/lib/gamification/schemas";
import { result } from "@/lib/gamification/test-fixtures";
import { StarterMissionList, QuestsTile, WeeklyMissionList } from "./quests";

vi.mock("@/lib/gamification/api", () => ({
  api: {
    getProgress: () => new Promise(() => {}),
    getConfig: () => new Promise(() => {}),
    getFlags: () => new Promise(() => {}),
    getMissions: () => new Promise(() => {}),
  },
  mockApi: null,
}));

beforeAll(() => {
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
});
beforeEach(() => celebrations.getState().clear());

const missions: WalletMissions = {
  starter: {
    day: 3,
    of: 7,
    earned: 1000,
    target: 3000,
    items: [
      { id: "m-1", title: "باشگاه و پروفایلت را انتخاب کن", status: "", reward: 1000, done: false },
      { id: "m-2", title: "اولین پیش‌بینی‌ات را بکن", status: "در بازی اول پیش‌بینی کردی", reward: 1000, done: true },
      { id: "m-3", title: "به اولین لیگ دوستانه‌ات بپیوند", status: "", reward: 1000, done: false },
    ],
  },
  weekly: [
    { title: "در ۳ روز مسابقه پیش‌بینی کن", progress: 1, target: 3, reward: 150 },
    { title: "۱۰ پیش‌بینی زندهٔ درست", progress: 10, target: 10, reward: 150 },
  ],
  caps: [],
};
const progress = (level: number, totalXp: number): UserProgress => ({
  userId: "me",
  totalXp,
  level,
  coins: { free: 0, premium: 0 },
  dailyXp: { earned: 0, softCap: 300, reduced: false },
  streak: { current: 0, best: 0, lastDayKey: null, freezesHeld: 0, status: "none" },
  combo: { count: 0, multiplier: 1 },
  pinnedBadges: [],
  badgeCount: 0,
});

function setup(ui: React.ReactNode, p = progress(7, 1640), m: WalletMissions = missions) {
  const qc = new QueryClient();
  qc.setQueryData(gamificationKeys.config, mockConfig);
  qc.setQueryData(gamificationKeys.flags, defaultFlags);
  qc.setQueryData(gamificationKeys.progress, p);
  qc.setQueryData(gamificationKeys.missions, m);
  render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
  return qc;
}

describe("StarterMissionList", () => {
  it("lists the first week's missions with done count, reward and status", () => {
    setup(<StarterMissionList title="هفتهٔ اول" />);
    const section = screen.getByRole("region", { name: /هفتهٔ اول/ });
    expect(within(section).getByText(copy.doneOf(1, 3))).toBeInTheDocument();
    expect(within(section).getByLabelText(copy.questAria("باشگاه و پروفایلت را انتخاب کن", 0, 1, false))).toBeInTheDocument();
    expect(within(section).getByLabelText(copy.questAria("اولین پیش‌بینی‌ات را بکن", 1, 1, true))).toBeInTheDocument();
    expect(within(section).getByText("در بازی اول پیش‌بینی کردی")).toBeInTheDocument();
    expect(within(section).getAllByText(copy.questOpen)).toHaveLength(2);
    expect(within(section).getAllByText(/۱٬۰۰۰/)).toHaveLength(3);
  });

  it("hides when there are no starter missions", () => {
    setup(<StarterMissionList title="هفتهٔ اول" />, undefined, { ...missions, starter: { ...missions.starter, items: [] } });
    expect(screen.queryByRole("region", { name: /هفتهٔ اول/ })).toBeNull();
  });
});

describe("WeeklyMissionList", () => {
  it("lists this week's missions with progress and done count", () => {
    setup(<WeeklyMissionList title="این هفته" />);
    const section = screen.getByRole("region", { name: /این هفته/ });
    expect(within(section).getByText(copy.doneOf(1, 2))).toBeInTheDocument();
    expect(within(section).getByLabelText(copy.questAria("در ۳ روز مسابقه پیش‌بینی کن", 1, 3, false))).toBeInTheDocument();
    expect(within(section).getByLabelText(copy.questAria("۱۰ پیش‌بینی زندهٔ درست", 10, 10, true))).toBeInTheDocument();
    expect(within(section).getByText(new RegExp(copy.questInProgress))).toBeInTheDocument();
  });

  it("shows weekly missions locked below their level, open from it", () => {
    setup(<WeeklyMissionList title="این هفته" feature="weeklyQuests" />, progress(5, 900));
    expect(screen.getByRole("group")).toHaveAccessibleName(new RegExp(`${copy.weeklyQuests}، ${copy.locked}. ${copy.levelRequired(6)}`));
    expect(screen.queryByText("در ۳ روز مسابقه پیش‌بینی کن")).toBeNull();
  });

  it("shows weekly missions once unlocked", () => {
    setup(<WeeklyMissionList title="این هفته" feature="weeklyQuests" />);
    expect(screen.getByLabelText(copy.questAria("در ۳ روز مسابقه پیش‌بینی کن", 1, 3, false))).toBeInTheDocument();
  });
});

describe("applyReward", () => {
  it("refreshes wallet missions and plays the completion after the XP moment", async () => {
    const qc = setup(<StarterMissionList title="هفتهٔ اول" />);
    const spy = vi.spyOn(qc, "invalidateQueries");
    applyReward(
      qc,
      result({
        id: "q1",
        questProgress: [{ questId: "m-1", title: "باشگاه و پروفایلت را انتخاب کن", progress: 1, target: 1, completedNow: true, reward: { xp: 40, coins: 40 } }],
      }),
    );
    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: gamificationKeys.missions }));
    const kinds = [celebrations.getState().current, ...celebrations.getState().queue].map((c) => c?.kind);
    expect(kinds).toEqual(["xp", "quest"]);
  });
});

describe("formatTimeLeft", () => {
  it("is coarse and never negative", () => {
    expect([30_000, 45 * 60_000, 6 * 3_600_000, 50 * 3_600_000, -5].map(formatTimeLeft)).toEqual(["۱ دقیقه", "۴۵ دقیقه", "۶ ساعت", "۲ روز", "۱ دقیقه"]);
  });
});

describe("QuestsTile (Home)", () => {
  it("says how many are done and shows the next open mission", () => {
    setup(<QuestsTile />);
    const tile = screen.getByRole("link");
    expect(tile).toHaveAttribute("href", "/quests");
    expect(tile).toHaveAccessibleName(
      `${copy.questsTitle}، ${copy.doneOf(1, 3)}. ${copy.next}: ${copy.questAria("باشگاه و پروفایلت را انتخاب کن", 0, 1, false)}`,
    );
  });

  it("reads all done once every starter mission is finished", () => {
    setup(<QuestsTile />, undefined, {
      ...missions,
      starter: { ...missions.starter, items: missions.starter.items.map((m) => ({ ...m, done: true })) },
    });
    expect(screen.getByRole("link")).toHaveAccessibleName(`${copy.questsTitle}، ${copy.allDoneMissions}`);
  });

  it("holds its space until the missions load", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <QuestsTile />
      </QueryClientProvider>,
    );
    expect(screen.queryByRole("link")).toBeNull();
  });
});
