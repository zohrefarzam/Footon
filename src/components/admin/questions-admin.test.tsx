import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { QuestionsAdmin } from "./questions-admin";

const OPTIONS = ["الف", "ب", "پ", "ت"];
const question = {
  id: "q1",
  text: "کدوم تیم قهرمان می‌شه؟",
  options: OPTIONS,
  correctOption: 0,
  isActive: true,
  createdAtUtc: "2026-12-01T00:00:00Z",
  updatedAtUtc: "2026-12-01T00:00:00Z",
};
const settings = { coinsPerCorrectAnswer: "50", slots: ["09:00", "21:00"], timeZoneId: "Asia/Tehran" };
const summary = { roundsOpened: "3", roundsCompleted: 2, served: 120, answered: 80, correct: 60, rightRate: 0.75, uniquePlayers: 40 };
const engagement = {
  items: [{ questionId: "q1", text: question.text, isActive: true, served: 120, answered: 80, correct: 60, rightRate: "0.75" }],
  page: 1,
  pageSize: 5,
  total: 1,
};

describe("daily questions admin", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the plan, questions and engagement; toggles a question and saves a new right option", async () => {
    const puts: unknown[] = [];
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const { pathname } = new URL(url, "http://x");
        const method = init?.method ?? "GET";
        if (pathname === "/api/admin/questions" && method === "GET") return json({ items: [question], page: 1, pageSize: 10, total: 1 });
        if (pathname === "/api/admin/questions/settings") return json(settings);
        if (pathname === "/api/admin/questions/engagement") return json(summary);
        if (pathname === "/api/admin/questions/engagement/questions") return json(engagement);
        if (pathname === "/api/admin/questions/q1" && method === "PUT") {
          const body = JSON.parse(String(init?.body));
          puts.push(body);
          return json({ ...question, ...body });
        }
        return new Response(null, { status: 404 });
      }),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <QuestionsAdmin />
      </QueryClientProvider>,
    );

    // the schedule and reward, then the question and its engagement
    expect(await screen.findByText("۰۹:۰۰")).toBeTruthy();
    expect(screen.getByText("جایزهٔ هر جواب درست")).toBeTruthy();
    expect(screen.getAllByText(question.text).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("سؤالِ دیده‌شده").parentElement?.textContent).toContain("۱۲۰");
    expect(screen.getByText("نرخ درستی").parentElement?.textContent).toContain("۷۵");
    expect(screen.getAllByText("۲۱:۰۰").length).toBeGreaterThanOrEqual(1);

    // the row's switch turns the question off in place
    fireEvent.click(screen.getByRole("switch", { name: `فعال بودن سؤال: ${question.text}` }));
    await waitFor(() => expect(puts).toHaveLength(1));
    expect(puts[0]).toMatchObject({ text: question.text, isActive: false });

    // the editor has four options and marks the second one as right, then saves the whole question
    fireEvent.click(screen.getByRole("button", { name: `ویرایش سؤال: ${question.text}` }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getAllByLabelText(/^متن گزینهٔ/)).toHaveLength(4);
    fireEvent.click(within(dialog).getByLabelText("جواب درست: گزینهٔ ۲"));
    fireEvent.click(within(dialog).getByRole("button", { name: "ذخیره" }));
    await waitFor(() => expect(puts).toHaveLength(2));
    expect(puts[1]).toEqual({ text: question.text, options: OPTIONS, correctOption: 1, isActive: false });
  });
});
