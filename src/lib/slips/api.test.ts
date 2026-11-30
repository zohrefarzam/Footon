import { describe, expect, it } from "vitest";

import { withVote } from "./api";

describe("withVote", () => {
  it("makes the first vote 100% on its pick", () => {
    expect(withVote({ home: 0, draw: 0, away: 0, votes: 0, myPick: null }, "home")).toMatchObject({ home: 100, draw: 0, away: 0, votes: 1, myPick: "Home" });
  });

  it("adds one vote to the existing split", () => {
    // 3 votes: 2 home, 1 away → +1 draw = 2/1/1 of 4
    expect(withVote({ home: 67, draw: 0, away: 33, votes: 3 }, "draw")).toMatchObject({ home: 50, draw: 25, away: 25, votes: 4, myPick: "Draw" });
  });
});
