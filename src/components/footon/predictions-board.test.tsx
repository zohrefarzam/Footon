import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PredictionsBoard, type CouponEntry } from "./predictions-board";
import { matches } from "@/lib/mock-data";

const match = { ...matches.find((m) => m.status === "upcoming")!, id: "m1" };
const challenge = { id: "c1", name: "Derby", players: 1, finished: false };
const pick = { id: "p1", type: "result" as const, pick: "1", stake: 100 };

const entry = (over: Partial<CouponEntry> = {}): CouponEntry => ({ match, slip: [], settled: false, challenge, ...over });

describe("PredictionsBoard challenges", () => {
  it("lists a challenge nobody joined, linking to the challenge", () => {
    render(<PredictionsBoard entries={[entry()]} />);
    expect(screen.getByText("منتظر دوستات")).toBeTruthy();
    expect(screen.getByRole("link", { name: /چالش Derby/ }).getAttribute("href")).toBe("/challenges/c1");
    expect(screen.queryByText("اگه همه درست دربیان")).toBeNull();
  });

  it("shows one entry per match when the challenge has picks", () => {
    render(<PredictionsBoard entries={[entry({ slip: [pick], challenge: { ...challenge, players: 3 } })]} />);
    expect(screen.getAllByRole("link", { name: /چالش Derby/ })).toHaveLength(1);
    expect(screen.getByText("اگه همه درست دربیان")).toBeTruthy();
  });

  it("keeps a plain slip linking to its match", () => {
    render(<PredictionsBoard entries={[entry({ slip: [pick], challenge: undefined })]} />);
    expect(screen.getByRole("link", { name: /ویرایش/ }).getAttribute("href")).toBe("/match/m1");
  });
});
