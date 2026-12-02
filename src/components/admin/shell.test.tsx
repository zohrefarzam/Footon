import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

import { AdminShell } from "./shell";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/teams", useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

describe("admin shell on phones", () => {
  it("opens the sections from the menu button and marks the open one", async () => {
    render(
      <AdminShell username="root">
        <p>page</p>
      </AdminShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: "منوی بخش‌ها" }));
    const drawer = await screen.findByRole("dialog");
    const nav = within(drawer).getByRole("navigation", { name: "بخش‌های مدیریت" });
    expect(within(nav).getAllByRole("link")).toHaveLength(10);
    expect(within(nav).getByRole("link", { name: "تیم‌ها" }).getAttribute("aria-current")).toBe("page");
    expect(within(drawer).getByText("root")).toBeTruthy();
    expect(within(drawer).getByRole("button", { name: "خروج" })).toBeTruthy();
    // a section link closes the drawer
    fireEvent.click(within(nav).getByRole("link", { name: "ادمین‌ها" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
