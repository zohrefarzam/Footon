import { afterEach, describe, expect, it, vi } from "vitest";

import { challengeHref, sortChallenges, type ChallengeWithMatch } from "@/lib/challenges";
import { inviteFriendsToChallenge, myOpenChallengeOn, myPicks, toChallenge, type Card } from "./challenges";

const card = (over: Partial<Card> = {}): Card => ({
  id: "c1",
  name: "Derby",
  status: "Open",
  entry: 500,
  members: [{ userId: "u1", name: "Sara", initial: "S" }],
  mine: true,
  joined: true,
  match: { id: "m1", homeTeam: { name: "Chelsea" }, awayTeam: { name: "Liverpool" }, status: "Scheduled", kickoffUtc: "2099-01-01T18:00:00Z" },
  ...over,
});

describe("myOpenChallengeOn", () => {
  it("takes the match you made a running challenge on", () => {
    expect(myOpenChallengeOn([card()], "m1")?.id).toBe("c1");
  });

  it("leaves other matches alone", () => {
    expect(myOpenChallengeOn([card()], "m2")).toBeUndefined();
  });

  it("ignores challenges made by someone else", () => {
    expect(myOpenChallengeOn([card({ mine: false })], "m1")).toBeUndefined();
  });

  it("frees the match once the challenge is cancelled or settled", () => {
    expect(myOpenChallengeOn([card({ status: "Cancelled" })], "m1")).toBeUndefined();
    expect(myOpenChallengeOn([card({ status: "Settled" })], "m1")).toBeUndefined();
  });
});

describe("toChallenge", () => {
  it("reads a cancelled challenge as expired, even for its creator", () => {
    expect(toChallenge(card({ status: "Cancelled" }), "2098-12-31").status).toBe("expired");
  });

  it("keeps a running challenge nobody has joined as joined for its creator", () => {
    expect(toChallenge(card(), "2098-12-31")).toMatchObject({ status: "joined", mine: true });
  });
});

describe("sortChallenges", () => {
  const NOW = Date.parse("2099-01-01T12:00:00Z");
  const row = (id: string, status: "joined" | "invited" | "finished" | "expired", kickoffAt: string, live = false) =>
    ({ id, status, match: { status: live ? "live" : status === "finished" ? "finished" : "upcoming", kickoffAt } }) as unknown as ChallengeWithMatch;
  const order = (l: ChallengeWithMatch[]) => sortChallenges(l, NOW).map((c) => c.id);

  it("puts live first, then upcoming soonest-first, then finished, then expired", () => {
    expect(
      order([
        row("expired", "expired", "2099-01-02T18:00:00Z"),
        row("later", "joined", "2099-01-03T18:00:00Z"),
        row("done", "finished", "2098-12-30T18:00:00Z"),
        row("soon", "invited", "2099-01-01T18:00:00Z"),
        row("live", "joined", "2099-01-01T10:00:00Z", true),
      ]),
    ).toEqual(["live", "soon", "later", "done", "expired"]);
  });

  it("treats a joined match past kickoff as live even if the backend still says upcoming", () => {
    expect(order([row("soon", "joined", "2099-01-01T18:00:00Z"), row("started", "joined", "2099-01-01T11:30:00Z")])[0]).toBe("started");
  });

  it("lists the most recently finished first", () => {
    expect(order([row("old", "finished", "2098-12-01T18:00:00Z"), row("new", "finished", "2098-12-30T18:00:00Z")])).toEqual(["new", "old"]);
  });
});

describe("challengeHref", () => {
  afterEach(() => vi.unstubAllEnvs());
  const live = { id: "c1", status: "joined", match: { status: "live" } } as ChallengeWithMatch;

  it("keeps the mock's live league on /play", () => {
    vi.stubEnv("NEXT_PUBLIC_GAMIFICATION_API", "");
    expect(challengeHref(live)).toBe("/play");
  });

  it("opens the backend's live challenge on its own page", () => {
    vi.stubEnv("NEXT_PUBLIC_GAMIFICATION_API", "/api/gamification");
    expect(challengeHref(live)).toBe("/challenges/c1");
  });
});

describe("myPicks", () => {
  const row = (you: boolean, picks: { market: string; pick: string; result?: string; multiplier?: number; points?: number }[]) =>
    ({ userId: you ? "me" : "u2", name: "x", initial: "x", rank: 1, score: 0, right: 0, calls: 0, picks, you });

  it("reads your coin-free picks back from your own table row", () => {
    const d = { card: card(), payout: null, standings: [row(false, [{ market: "Result", pick: "2" }]), row(true, [{ market: "Score", pick: "2-1", result: "Won", multiplier: 7.5, points: 75 }, { market: "Nope", pick: "?" }])] };
    expect(myPicks(d)).toEqual([{ id: "Score", type: "score", pick: "2-1", stake: 0, result: "right", multiplier: 7.5, points: 75 }]);
  });

  it("is empty before the table has you", () => {
    expect(myPicks(undefined)).toEqual([]);
  });
});

describe("inviteFriendsToChallenge", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("posts the picked friends to the challenge's invites endpoint", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    await inviteFriendsToChallenge("c1", ["u1", "u2"]);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/predictions/challenges/c1/invites",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ userIds: ["u1", "u2"] }) }),
    );
  });

  it("batches more than 20 picked friends, since the server takes 20 per call", async () => {
    const fetchMock = vi.fn(async (...args: [string, RequestInit?]) => {
      void args;
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const ids = Array.from({ length: 45 }, (_, i) => `u${i}`);
    await inviteFriendsToChallenge("c1", ids);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).userIds)).toEqual([
      ids.slice(0, 20),
      ids.slice(20, 40),
      ids.slice(40),
    ]);
  });

  it("does nothing with no friends picked, and throws the server's refusal", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ title: "Challenge is closed" }), { status: 409 }));
    vi.stubGlobal("fetch", fetchMock);
    await inviteFriendsToChallenge("c1", []);
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(inviteFriendsToChallenge("c1", ["u1"])).rejects.toMatchObject({ code: "conflict" });
  });
});
