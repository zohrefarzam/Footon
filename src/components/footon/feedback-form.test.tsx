import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FeedbackForm } from "./feedback-form";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("FeedbackForm", () => {
  it("asks for a real message before sending", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<FeedbackForm />);
    await userEvent.type(screen.getByLabelText("پیام تو"), "کوتاه");
    await userEvent.click(screen.getByRole("button", { name: "فرستادن پیام" }));
    expect(screen.getByRole("alert")).toHaveTextContent("حداقل ۱۰ حرف");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the message and shows the received state", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<FeedbackForm />);
    await userEvent.type(screen.getByLabelText("پیام تو"), "سلام، یه پیشنهاد خوب برای بازی دارم.");
    await userEvent.type(screen.getByLabelText(/راه ارتباط/), "@sara");
    await userEvent.click(screen.getByRole("button", { name: "فرستادن پیام" }));
    expect(await screen.findByText("پیامت رسید")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/feedback",
      expect.objectContaining({ method: "POST", body: JSON.stringify({ message: "سلام، یه پیشنهاد خوب برای بازی دارم.", contact: "@sara" }) }),
    );
  });

  it("keeps the typed message when sending fails and points at Telegram", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 503 })));
    render(<FeedbackForm />);
    const box = screen.getByLabelText("پیام تو");
    await userEvent.type(box, "سلام، یه پیشنهاد خوب برای بازی دارم.");
    await userEvent.click(screen.getByRole("button", { name: "فرستادن پیام" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("راه ارسال مستقیم");
    expect(box).toHaveValue("سلام، یه پیشنهاد خوب برای بازی دارم.");
  });
});
