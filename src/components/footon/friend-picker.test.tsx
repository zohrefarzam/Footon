import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { Friend } from "./friend-list";
import { FriendPicker } from "./friend-picker";

const friends: Friend[] = [
  { id: "u1", username: "sara", name: "سارا", clubs: [] },
  { id: "u2", username: "nima90", clubs: [] },
];

describe("FriendPicker", () => {
  it("opens the friends dropdown and picks a friend", () => {
    const onChange = vi.fn();
    render(<FriendPicker friends={friends} selected={[]} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: /با کی کل‌کل کنی/ });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    const sara = within(screen.getByRole("dialog")).getByRole("button", { name: /سارا/ });
    expect(sara).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(sara);
    expect(onChange).toHaveBeenCalledWith(["u1"]);
  });

  it("shows who is picked and unchecks a picked friend", () => {
    const onChange = vi.fn();
    render(<FriendPicker friends={friends} selected={["u1"]} onChange={onChange} />);
    const trigger = screen.getByRole("button", { name: /سارا/ });
    expect(trigger).toHaveTextContent("سارا");
    fireEvent.click(trigger);
    const sara = within(screen.getByRole("dialog")).getByRole("button", { name: /سارا/ });
    expect(sara).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(sara);
    expect(onChange).toHaveBeenCalledWith([]);
  });
});
