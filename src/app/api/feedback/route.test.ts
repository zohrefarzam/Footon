import { afterEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const session = vi.hoisted(() => ({
  accessToken: vi.fn<() => Promise<string | null>>(),
  refreshSession: vi.fn<() => Promise<string | null>>(),
  backend: vi.fn<typeof fetch>(),
}));

vi.mock("@/lib/server/session", () => session);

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
  vi.clearAllMocks();
});

describe("POST /api/feedback", () => {
  it("refuses a message that is too short", async () => {
    expect((await post({ message: "کوتاه" })).status).toBe(400);
    expect(session.backend).not.toHaveBeenCalled();
  });

  it("sends the note and optional contact to the feedback service", async () => {
    session.accessToken.mockResolvedValue("tok");
    session.backend.mockResolvedValue(
      Response.json({ id: "1b4e28ba-2fa1-11d2-883f-0016d3cca427", submittedAtUtc: "2026-12-27T10:00:00Z" }),
    );
    const res = await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم.", contact: "@sara" });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: "1b4e28ba-2fa1-11d2-883f-0016d3cca427" });
    expect(session.backend).toHaveBeenCalledWith(
      "feedback/feedback",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ authorization: "Bearer tok" }),
        body: JSON.stringify({ text: "سلام، یه پیشنهاد خوب برای بازی دارم.", contact: "@sara" }),
      }),
    );
  });

  it("sends null contact when none is given", async () => {
    session.accessToken.mockResolvedValue("tok");
    session.backend.mockResolvedValue(new Response(null, { status: 200 }));
    const res = await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم." });
    expect(res.status).toBe(200);
    expect(JSON.parse(String(session.backend.mock.calls[0][1]?.body))).toEqual({
      text: "سلام، یه پیشنهاد خوب برای بازی دارم.",
      contact: null,
    });
  });

  it("refreshes the session once on 401", async () => {
    session.accessToken.mockResolvedValue("old");
    session.refreshSession.mockResolvedValue("fresh");
    session.backend
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ id: "id", submittedAtUtc: "2026-12-27T10:00:00Z" }));
    expect((await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم." })).status).toBe(200);
    expect(session.backend).toHaveBeenCalledTimes(2);
    expect(session.backend.mock.calls[1][1]?.headers).toMatchObject({ authorization: "Bearer fresh" });
  });

  it("answers 401 without a session and 502 when the service is unreachable", async () => {
    session.accessToken.mockResolvedValue(null);
    expect((await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم." })).status).toBe(401);

    session.accessToken.mockResolvedValue("tok");
    session.backend.mockRejectedValue(new Error("offline"));
    expect((await post({ message: "سلام، یه پیشنهاد خوب برای بازی دارم." })).status).toBe(502);
  });
});
