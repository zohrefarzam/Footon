import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { MissionsAdmin } from "./missions-admin";

const mission = {
  id: "m1",
  titleEn: "Make your first prediction",
  titleFa: "اولین پیش‌بینی‌ات را بکن",
  metric: "first_prediction",
  target: 1,
  rewardCoins: "1000",
  sortOrder: "1",
  isActive: true,
  createdAtUtc: "2026-12-01T00:00:00Z",
  updatedAtUtc: "2026-12-01T00:00:00Z",
};

describe("starter missions admin", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists missions, toggles one in place and creates a new one", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    const puts: unknown[] = [];
    const posts: unknown[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const { pathname } = new URL(url, "http://x");
        const method = init?.method ?? "GET";
        if (pathname === "/api/admin/starter-missions" && method === "GET") return json({ items: [mission], page: 1, pageSize: 10, total: 1 });
        if (pathname === "/api/admin/starter-missions/m1" && method === "PUT") {
          const body = JSON.parse(String(init?.body));
          puts.push(body);
          return json({ ...mission, ...body });
        }
        if (pathname === "/api/admin/starter-missions" && method === "POST") {
          const body = JSON.parse(String(init?.body));
          posts.push(body);
          return json({ ...mission, ...body, id: "m2" });
        }
        return new Response(null, { status: 404 });
      }),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MissionsAdmin />
      </QueryClientProvider>,
    );

    expect(await screen.findByText(mission.titleFa)).toBeTruthy();
    expect(screen.getByText(/first_prediction/)).toBeTruthy();

    fireEvent.click(screen.getByRole("switch", { name: `فعال بودن ${mission.titleFa}` }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({ titleFa: mission.titleFa, metric: mission.metric, isActive: false });

    fireEvent.click(screen.getAllByRole("button", { name: "مأموریت تازه" })[0]);
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("اسم فارسی"), { target: { value: "به دوستت معرفی کن" } });
    fireEvent.change(within(dialog).getByLabelText("اسم انگلیسی"), { target: { value: "Invite a friend" } });
    fireEvent.change(within(dialog).getByLabelText(/کاری که سرور/), { target: { value: "invite_friend" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "بساز" }));
    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0]).toMatchObject({
      id: null,
      titleFa: "به دوستت معرفی کن",
      titleEn: "Invite a friend",
      metric: "invite_friend",
      target: 1,
      rewardCoins: 1000,
      sortOrder: 0,
      isActive: true,
    });
  });
});
