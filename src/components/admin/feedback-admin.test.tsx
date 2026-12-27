import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { FeedbackAdmin } from "./feedback-admin";

const item = {
  id: "f1",
  userId: "u1",
  username: "sara",
  text: "سلام، یه پیشنهاد خوب برای بازی دارم.",
  contact: "@sara",
  submittedAtUtc: "2026-12-27T10:00:00Z",
};

describe("feedback admin", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("lists feedback from the backend with the player, contact and text", async () => {
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    const fetchMock = vi.fn(async (url: string) => {
      void url;
      return json({ items: [item], page: 1, pageSize: 10, total: 1 });
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <FeedbackAdmin />
      </QueryClientProvider>,
    );
    expect(await screen.findByText(item.text)).toBeTruthy();
    expect(screen.getByText("sara")).toBeTruthy();
    expect(screen.getByText("@sara")).toBeTruthy();
    expect(String(fetchMock.mock.calls[0][0])).toBe("/api/admin/feedback?page=1&pageSize=10");
  });
});
