import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

let ip = 0;
const nextIp = () => `10.0.0.${++ip}`;
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": nextIp() },
      body: JSON.stringify(body),
    }),
  );

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/feedback", () => {
  it("refuses a message that is too short", async () => {
    expect((await post({ message: "کوتاه" })).status).toBe(400);
  });

  it("sends the note and optional contact to the configured Telegram chat", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "tok");
    vi.stubEnv("TELEGRAM_FEEDBACK_CHAT_ID", "42");
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم.", contact: "@sara" });
    expect(res.status).toBe(204);
    expect(fetchMock).toHaveBeenCalledWith("https://api.telegram.org/bottok/sendMessage", expect.objectContaining({ method: "POST" }));
    const sent = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(sent.chat_id).toBe("42");
    expect(sent.text).toContain("سلام، یه پیشنهاد خوب برای بازی دارم.");
    expect(sent.text).toContain("راه ارتباط: @sara");
  });

  it("logs in dev without Telegram config and returns 503 in production", async () => {
    const log = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    vi.stubEnv("TELEGRAM_FEEDBACK_CHAT_ID", "");
    expect((await post({ message: "پیام تستی برای حالت توسعه" })).status).toBe(204);
    expect(log).toHaveBeenCalled();

    vi.stubEnv("NODE_ENV", "production");
    expect((await post({ message: "پیام تستی برای حالت تولید" })).status).toBe(503);
  });
});
