import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ChallengeWithMatch } from "@/lib/challenges";
import { RealChallenge } from "./real-challenge";

const mocks = vi.hoisted(() => ({
  useChallengeDetail: vi.fn(),
  myPicks: vi.fn(),
}));

vi.mock("@/lib/slips/challenges", () => ({
  useChallengeDetail: mocks.useChallengeDetail,
  myPicks: mocks.myPicks,
  linkOf: () => "link",
  toChallenge: () => challenge,
  useChallengeMessages: () => ({ data: [] }),
  useJoinChallenge: () => vi.fn(async () => true),
  useSendMessage: () => vi.fn(async () => true),
}));

vi.mock("@/lib/gamification/queries", () => ({
  useProgress: () => ({ data: { userId: "u1", coins: { free: 5000 } } }),
}));

vi.mock("@/lib/realtime/use-live-socket", () => ({ useLiveSocket: vi.fn() }));
vi.mock("./real-match", () => ({ RealPredict: () => null, RealPreMatch: () => null }));
vi.mock("./real-live-question", () => ({ ChatLiveQuestion: () => null, useChatLiveKey: () => undefined }));
vi.mock("./match-centre", () => ({
  MatchCentre: ({ sections }: { sections: { label: string }[] }) => (
    <nav aria-label="sections">
      {sections.map((s) => (
        <span key={s.label}>{s.label}</span>
      ))}
    </nav>
  ),
}));

let picks: { type: string; pick: string }[] = [];
let challenge: ChallengeWithMatch;

function labels() {
  return [...screen.getByRole("navigation").children].map((el) => el.textContent);
}

describe("RealChallenge", () => {
  beforeEach(() => {
    picks = [];
    challenge = {
      id: "c1",
      name: "چالش جمعه",
      status: "finished",
      entry: 1000,
      members: ["u1"],
      rules: { stake: "free" },
      match: { id: "m1", status: "finished", kickoff: "21:00", kickoffAt: "2026-12-23T18:00:00Z", home: { name: "گل‌گهر", code: "GOL" }, away: { name: "پرسپولیس", code: "PER" } },
    } as unknown as ChallengeWithMatch;
    mocks.myPicks.mockImplementation(() => picks);
    mocks.useChallengeDetail.mockReturnValue({
      data: {
        card: { id: "c1", name: "چالش جمعه", entry: 1000, members: [{ userId: "u1", name: "تو", initial: "ت" }], match: { id: "m1", kickoffUtc: "2026-12-23T18:00:00Z" } },
        standings: [{ userId: "u1", name: "تو", initial: "ت", rank: 1, score: 20, right: 1, calls: 2, you: true }],
        payout: null,
      },
      isError: false,
    });
  });

  it("skips the empty Predict tab on a finished challenge with no picks and opens on the table", () => {
    render(<RealChallenge id="c1" />);
    expect(labels()).toEqual(["لیگ", "چت", "پیش از بازی"]);
  });

  it("keeps Predict for a finished challenge when you made picks", () => {
    picks = [{ type: "winner", pick: "home" }];
    render(<RealChallenge id="c1" />);
    expect(labels()).toEqual(["لیگ", "پیش‌بینی", "چت", "پیش از بازی"]);
  });

  it("skips Predict on a closed or cancelled challenge and opens on the league", () => {
    challenge = { ...challenge, status: "expired" };
    picks = [{ type: "winner", pick: "home" }];
    render(<RealChallenge id="c1" />);
    expect(labels()).toEqual(["لیگ", "پیش از بازی"]);
  });

  it("keeps Predict first before kickoff", () => {
    challenge = { ...challenge, status: "joined", match: { ...challenge.match, status: "upcoming" } };
    render(<RealChallenge id="c1" />);
    expect(labels()).toEqual(["مدیریت چالش", "پیش‌بینی", "چت", "پیش از بازی"]);
  });
});
