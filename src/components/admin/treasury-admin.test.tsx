import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { TreasuryAdmin } from "./treasury-admin";

const report = {
  from: "2026-12-21",
  to: "2026-12-27",
  totalCredited: "15000",
  totalDebited: "5500",
  netChange: "9500",
  entryCount: "4",
  kinds: [
    { currency: "coins", kind: "reward", isAppFlow: true, credited: "15000", debited: "0", net: "15000", entryCount: 3 },
    { currency: "coins", kind: "stake", isAppFlow: true, credited: "0", debited: "5500", net: "-5500", entryCount: 1 },
  ],
  days: [{ date: "2026-12-27", currency: "coins", credited: "15000", debited: "5500", net: "9500", entryCount: 4 }],
};
const entry = { id: "7", userId: "u-1", occurredAtUtc: "2026-12-27T10:30:00", currency: "coins", kind: "reward", amount: "1500", balanceAfter: "4000", title: "جایزهٔ پیش‌بینی", context: "match:1" };

describe("treasury admin", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the report and entries, then refetches with a picked currency", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(url);
        const { pathname } = new URL(url, "http://x");
        const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
        if (pathname === "/api/admin/treasury/report") return json(report);
        if (pathname === "/api/admin/treasury/entries") return json({ items: [entry], nextCursor: null });
        return new Response(null, { status: 404 });
      }),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <TreasuryAdmin />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("جایزهٔ پیش‌بینی")).toBeTruthy();
    expect(screen.getAllByText(/۱۵٬۰۰۰/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/۹٬۵۰۰/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("مانده ۴٬۰۰۰")).toBeTruthy();
    expect(screen.getAllByText("reward").length).toBeGreaterThanOrEqual(1);

    const currency = screen.getByLabelText("ارز");
    await waitFor(() => expect(currency.querySelectorAll("option")).toHaveLength(2));
    fireEvent.change(currency, { target: { value: "coins" } });
    await waitFor(() => {
      expect(urls.some((u) => u.includes("/api/admin/treasury/report") && u.includes("currency=coins"))).toBe(true);
      expect(urls.some((u) => u.includes("/api/admin/treasury/entries") && u.includes("currency=coins"))).toBe(true);
    });
  });

  it("pages transactions with the cursor and goes back to the cached page", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        urls.push(url);
        const u = new URL(url, "http://x");
        const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
        if (u.pathname === "/api/admin/treasury/report") return json(report);
        if (u.pathname === "/api/admin/treasury/entries") {
          const cursor = u.searchParams.get("cursor");
          return cursor === "42" ? json({ items: [{ ...entry, id: "8", title: "تراکنش دوم" }], nextCursor: null }) : json({ items: [entry], nextCursor: "42" });
        }
        return new Response(null, { status: 404 });
      }),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <TreasuryAdmin />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("جایزهٔ پیش‌بینی")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "صفحهٔ بعد" }));
    expect(await screen.findByText("تراکنش دوم")).toBeTruthy();
    expect(urls.some((u) => u.includes("/api/admin/treasury/entries") && u.includes("cursor=42"))).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "صفحهٔ قبل" }));
    expect(await screen.findByText("جایزهٔ پیش‌بینی")).toBeTruthy();
  });
});
