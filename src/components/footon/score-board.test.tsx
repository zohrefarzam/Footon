import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ScoreBoard } from "./score-board";

const home = { code: "CHE", name: "چلسی" };
const away = { code: "LIV", name: "لیورپول" };
// home wins: 1-0 likeliest, 5-0 the long shot past the fold
const options = [
  { pick: "5-0", multiplier: 100 },
  { pick: "2-0", multiplier: 38 },
  { pick: "1-0", multiplier: 32 },
  { pick: "2-1", multiplier: 16.5 },
  { pick: "3-1", multiplier: 36 },
  { pick: "1-1", multiplier: 10.5 },
  { pick: "0-1", multiplier: 17.6 },
];

const column = (name: string) => within(screen.getByRole("group", { name }));

describe("ScoreBoard", () => {
  it("sorts each side by likelihood, folds the long shots, and picks on tap", async () => {
    const onPick = vi.fn();
    render(<ScoreBoard home={home} away={away} options={options} onPick={onPick} />);
    const homeWins = column("برد چلسی").getAllByRole("button");
    expect(homeWins.map((b) => b.getAttribute("aria-label"))).toEqual([
      expect.stringContaining("چلسی ۲، لیورپول ۱"),
      expect.stringContaining("چلسی ۱، لیورپول ۰"),
      expect.stringContaining("چلسی ۳، لیورپول ۱"),
      expect.stringContaining("چلسی ۲، لیورپول ۰"),
    ]);
    expect(column("مساوی").getAllByRole("button")).toHaveLength(1);

    // the card never grows: "All scores" opens a sheet that holds every score
    await userEvent.click(screen.getByRole("button", { name: /همهٔ نتیجه‌ها/ }));
    const sheet = within(await screen.findByRole("dialog"));
    expect(sheet.getAllByRole("button", { name: /چلسی ۵، لیورپول ۰/ })).toHaveLength(1);
    await userEvent.click(sheet.getByRole("button", { name: /چلسی ۵، لیورپول ۰/ }));
    expect(onPick).toHaveBeenCalledWith("5-0");
    expect(screen.queryByRole("dialog")).toBeNull();

    await userEvent.click(homeWins[0]);
    expect(onPick).toHaveBeenCalledWith("2-1");
  });

  it("keeps a folded pick in view", () => {
    render(<ScoreBoard home={home} away={away} options={options} value="5-0" onPick={() => {}} />);
    expect(column("برد چلسی").getByRole("button", { pressed: true })).toHaveAccessibleName(/چلسی ۵، لیورپول ۰/);
  });
});
