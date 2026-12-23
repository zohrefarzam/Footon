import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/gamification/api/client";
import { errorText, readProblem, responseError } from "./problem";

describe("readProblem", () => {
  it("reads status, title, detail and trace id from a problem response", async () => {
    const res = new Response(JSON.stringify({ title: "locked", status: 409, traceId: "t1", detail: "d" }), { status: 409, headers: { "content-type": "application/problem+json" } });
    expect(await readProblem(res)).toEqual({ status: 409, title: "locked", detail: "d", traceId: "t1" });
  });

  it("keeps just the status when the body isn't JSON", async () => {
    expect(await readProblem(new Response("<html>", { status: 502 }))).toEqual({ status: 502 });
  });

  it("responseError maps the status and keeps the problem", async () => {
    const res = new Response(JSON.stringify({ title: "Match x is locked; it no longer accepts picks." }), { status: 409 });
    const err = await responseError(res);
    expect(err.code).toBe("conflict");
    expect(err.problem?.title).toBe("Match x is locked; it no longer accepts picks.");
  });
});

describe("errorText", () => {
  it("explains a locked match instead of a generic conflict", () => {
    const e = new ApiError("conflict", "HTTP 409", {
      status: 409,
      title: "Match 01a23c03-76b-747c-868c-a5749ea1fe2b is locked; it no longer accepts picks.",
      traceId: "00-3642991709f05ffe88c61f5319d3ba18-1983fd25519a6b37-00",
    });
    expect(errorText(e)).toBe("این بازی قفل شده؛ دیگه پیش‌بینی قبول نمی‌کنه. یه بازی دیگه انتخاب کن.");
  });

  it("keeps an unknown refusal's reason from the server, isolated for RTL", () => {
    const e = new ApiError("conflict", "HTTP 409", { status: 409, title: "Challenge name is taken" });
    expect(errorText(e)).toBe("سرور قبول نکرد: \u2068Challenge name is taken\u2069");
  });

  it("falls back to plain copy for 5xx and connectivity", () => {
    expect(errorText(new ApiError("server", "HTTP 500", { status: 500, title: "NullReferenceException" }))).toBe("سرور خطا داد. کمی بعد دوباره امتحان کن.");
    expect(errorText(new ApiError("offline"))).toBe("به سرور وصل نشد. اینترنتت را چک کن و دوباره امتحان کن.");
    expect(errorText(new Error("boom"))).toBe("سرور خطا داد. کمی بعد دوباره امتحان کن.");
  });

  it("maps insufficient coins", () => {
    expect(errorText(new ApiError("insufficient_balance"))).toBe("سکه‌هات کافی نیست.");
    expect(errorText(new ApiError("server", "HTTP 402", { status: 402, title: "Not enough coins" }))).toBe("سکه‌هات کافی نیست.");
  });
});
