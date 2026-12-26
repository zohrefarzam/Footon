import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Question, Today } from "@/lib/questions/api";
import { DailyQuestions } from "./daily-questions";

const mocks = vi.hoisted(() => ({ useTodayQuestions: vi.fn(), useAnswerQuestion: vi.fn() }));

vi.mock("@/lib/questions/api", () => ({
  useTodayQuestions: mocks.useTodayQuestions,
  useAnswerQuestion: mocks.useAnswerQuestion,
}));

const question = (over: Partial<Question> = {}): Question => ({
  id: "q1",
  text: "کدوم تیم قهرمان می‌شه؟",
  options: ["لیورپول", "سیتی", "آرسنال", "چلسی"],
  selectedOption: null,
  correctOption: null,
  isCorrect: null,
  coinsAwarded: null,
  ...over,
});

const today = (q: Question): Today => ({
  date: "2026-12-26",
  timeZone: "Asia/Tehran",
  coinsPerCorrectAnswer: 250,
  slots: [{ slot: "daily", state: "Open", roundId: "r1", questions: [q] }],
});

const mutate = vi.fn();
const idle = (over = {}) => ({ mutate, isPending: false, isError: false, ...over });

describe("DailyQuestions", () => {
  beforeEach(() => {
    mocks.useTodayQuestions.mockReset();
    mocks.useAnswerQuestion.mockReset();
    mutate.mockReset();
    mocks.useAnswerQuestion.mockReturnValue(idle());
  });

  it("shows four options and posts the chosen one to the slot's round", async () => {
    mocks.useTodayQuestions.mockReturnValue({ data: today(question()) });
    const user = userEvent.setup();
    render(<DailyQuestions />);

    const options = screen.getAllByRole("button");
    expect(options).toHaveLength(4);
    await user.click(screen.getByRole("button", { name: /آرسنال/ }));

    expect(mutate).toHaveBeenCalledWith({ roundId: "r1", questionId: "q1", option: 2 });
  });

  it("marks the right option and shows the coins after answering", () => {
    mocks.useTodayQuestions.mockReturnValue({
      data: today(question({ selectedOption: 2, correctOption: 2, isCorrect: true, coinsAwarded: 250 })),
    });
    render(<DailyQuestions />);

    expect(screen.getByText("جواب درست")).toBeInTheDocument();
    expect(screen.getByText("درست زدی")).toBeInTheDocument();
    expect(screen.getByRole("status").textContent).toContain("۲۵۰");
    expect(screen.getAllByRole("button").every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
  });

  it("does not allow answering a closed slot and hides when there are no questions", () => {
    mocks.useTodayQuestions.mockReturnValue({ data: undefined });
    const { rerender } = render(<DailyQuestions />);
    expect(screen.queryByRole("heading")).toBeNull();

    const closed: Today = { ...today(question()), slots: [{ slot: "daily", state: "Closed", roundId: "r1", questions: [question()] }] };
    mocks.useTodayQuestions.mockReturnValue({ data: closed });
    rerender(<DailyQuestions />);
    expect(screen.getAllByRole("button").every((b) => (b as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByText("مهلت این سؤال تموم شده.")).toBeInTheDocument();
  });
});
