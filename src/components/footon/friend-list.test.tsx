import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { performance } from "@/lib/mock-data";
import { FriendList, type Friend } from "./friend-list";

const mocks = vi.hoisted(() => ({ useFriendPerformance: vi.fn() }));

vi.mock("@/lib/profile/api", () => ({ useFriendPerformance: mocks.useFriendPerformance }));

const sara: Friend = { id: "u-sara", username: "sara", name: "سارا", clubs: [{ id: 541, name: "رئال مادرید" }] };
const reza: Friend = { id: "u-reza", username: "reza_k", name: "رضا", clubs: [] };

const loaded = (data: typeof performance) => ({ data, isPending: false, isError: false, isFetching: false, refetch: vi.fn() });

describe("FriendList", () => {
  beforeEach(() => mocks.useFriendPerformance.mockReset());

  it("opens a friend's prediction record when their row is tapped", async () => {
    mocks.useFriendPerformance.mockImplementation((id: string | null) => loaded(id ? performance : (undefined as never)));
    const user = userEvent.setup();
    render(<FriendList friends={[sara, reza]} />);

    await user.click(screen.getByRole("button", { name: /سارا/ }));

    expect(mocks.useFriendPerformance).toHaveBeenCalledWith("u-sara");
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "سارا" })).toBeTruthy();
    expect(within(dialog).getByText("کجا قوی‌تره")).toBeTruthy();
    expect(within(dialog).getByText("بار درست زده")).toBeTruthy();
    expect(within(dialog).queryByText("کجا قوی‌تری")).toBeNull();
  });

  it("shows the loading state shaped for the record while it arrives", async () => {
    mocks.useFriendPerformance.mockReturnValue({ data: undefined, isPending: true, isError: false, isFetching: true, refetch: vi.fn() });
    const user = userEvent.setup();
    render(<FriendList friends={[sara]} />);

    await user.click(screen.getByRole("button", { name: /سارا/ }));

    expect(screen.getByRole("dialog").textContent).toContain("در حال آوردن کارنامهٔ سارا");
  });

  it("shows a friend-neutral empty state when they have no predictions", async () => {
    mocks.useFriendPerformance.mockReturnValue(loaded({ ...performance, calls: 0 }));
    const user = userEvent.setup();
    render(<FriendList friends={[sara]} />);

    await user.click(screen.getByRole("button", { name: /سارا/ }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("هنوز پیش‌بینی نکرده")).toBeTruthy();
    expect(within(dialog).queryByRole("link")).toBeNull();
  });

  it("offers a retry when the record fails to load", async () => {
    const refetch = vi.fn();
    mocks.useFriendPerformance.mockReturnValue({ data: undefined, isPending: false, isError: true, isFetching: false, refetch });
    const user = userEvent.setup();
    render(<FriendList friends={[sara]} />);

    await user.click(screen.getByRole("button", { name: /سارا/ }));

    expect(screen.getByRole("alert").textContent).toContain("سارا");
    await user.click(screen.getByRole("button", { name: "دوباره امتحان کن" }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
