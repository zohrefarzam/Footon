// @vitest-environment node
import { describe, expect, it } from "vitest";

import { cookieMaxAge } from "./admin-session";

const now = Date.parse("2026-12-02T08:00:00Z");
const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
const jwt = (payload: object) => `${b64({ alg: "HS256" })}.${b64(payload)}.sig`;

describe("admin cookie lifetime", () => {
  it("follows the token's own exp first", () => {
    expect(cookieMaxAge(jwt({ exp: now / 1000 + 7200 }), "2026-12-02T08:05:00Z", now)).toBe(7200);
  });

  it("reads expiresAtUtc as UTC even without a zone", () => {
    expect(cookieMaxAge("opaque", "2026-12-02T10:00:00", now)).toBe(7200);
    expect(cookieMaxAge("opaque", "2026-12-02T10:00:00Z", now)).toBe(7200);
    expect(cookieMaxAge("opaque", "2026-12-02T13:30:00+03:30", now)).toBe(7200);
  });

  it("never gives a cookie that is already gone", () => {
    expect(cookieMaxAge("opaque", "2026-12-02T07:00:00Z", now)).toBe(3600);
    expect(cookieMaxAge("opaque", "junk", now)).toBe(3600);
    expect(cookieMaxAge("opaque", undefined, now)).toBe(3600);
  });
});
