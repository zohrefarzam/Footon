import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PredictionsBoard, type CouponEntry } from "./predictions-board";
import { formatSigned } from "@/lib/format";
import { matches, performance } from "@/lib/mock-data";
import type { Prediction } from "@/lib/predictions";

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

  it("keeps each slip's picks folded until its header is opened", () => {
    const { container } = render(<PredictionsBoard entries={[entry({ slip: [pick] })]} />);
    const details = container.querySelector<HTMLDetailsElement>("li details");
    expect(details?.open).toBe(false);
    expect(details?.querySelector("ul")?.textContent).toBeTruthy();
  });

  it("shows how many coins a settled match made or lost", () => {
    const slip: Prediction[] = [
      { id: "p1", type: "result", pick: "1", stake: 250, result: "right" },
      { id: "p2", type: "red", pick: "Yes", stake: 100, result: "wrong" },
    ];
    const { container } = render(
      <PredictionsBoard entries={[{ match: { ...match, boost: undefined, status: "finished", score: [2, 1] }, slip, settled: true }]} />,
    );
    expect(container.textContent).toContain("این بازی: ۳۵۰ سکه شرط");
    expect(container.textContent).toContain(formatSigned(150));
    expect(container.textContent).toContain("سود");
  });

  it("keeps the coin record folded until opened, with net, won, spent and ROI inside", () => {
    const { container } = render(<PredictionsBoard entries={[entry({ slip: [pick] })]} performance={performance} />);
    const details = container.querySelector("details");
    expect(details?.open).toBe(false);
    expect(container.textContent).toContain("کارنامهٔ پیش‌بینی‌ها");
    expect(container.textContent).toContain("سود کلی");
    expect(container.textContent).toContain(formatSigned(performance.coins!.net));
    expect(container.textContent).toContain("سکه برده‌ای");
    expect(container.textContent).toContain("سکه خرج کردی");
    expect(container.textContent).toContain("بازده");
  });
});
