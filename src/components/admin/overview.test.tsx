import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AdminOverview } from "./overview";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

const now = new Date().toISOString();
const action = (outcome: string, command: string) => ({
  id: crypto.randomUUID(),
  adminId: "a",
  adminUsername: "root",
  command,
  permission: null,
  target: null,
  payload: null,
  outcome,
  error: null,
  durationMs: 4,
  occurredAtUtc: now,
});

function backend(url: string) {
  if (url.startsWith("/api/admin/audit")) return { actions: [action("Succeeded", "SetPersianName"), action("Failed", "CreateAdmin")], nextAfterId: null };
  if (url.startsWith("/api/admin/admins")) return [{ id: "a", username: "root", permissions: [], isActive: true, mustChangePassword: true, createdAtUtc: now }];
  if (url.startsWith("/api/admin/teams")) return { teams: [{ id: 1, name: "Arsenal", persianName: null, persianNamePinned: false, code: "ARS", country: null, logo: null }], nextAfterId: 1 };
  if (url.startsWith("/api/admin/starter-missions")) return { items: [], page: 1, pageSize: 10, total: url.includes("active=true") ? 2 : 1 };
  return null;
}

describe("admin overview", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("draws the activity, what needs attention and the donuts", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(backend(url)), { status: 200 })));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AdminOverview />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("کار ثبت شده")).toBeTruthy();
    expect(screen.getByRole("img", { name: /موفق ۱، رد شد ۰، خطا ۱/ })).toBeTruthy();
    expect(await screen.findByText(/۱ ادمین هنوز رمز موقت دارن/)).toBeTruthy();
    expect(screen.getByText("۱+ تیم اسم فارسی ندارن", { exact: false })).toBeTruthy();
    expect(screen.getByText(/۱ کار به خطا خورد/)).toBeTruthy();
    // admin accounts donut: one admin, active but still on a temporary password
    expect(screen.getByRole("img", { name: "فعال ۰، فعال، با رمز موقت ۱، غیرفعال ۰" })).toBeTruthy();
    // starter missions donut: two on, one off
    expect(await screen.findByRole("img", { name: "روشن ۲، خاموش ۱" })).toBeTruthy();
    // 14 day columns, each a labelled button
    expect(screen.getAllByRole("button", { name: /کار$/ })).toHaveLength(14);
  });
});
