// @vitest-environment node
import { describe, expect, it } from "vitest";

import { ADMIN_TTL_MS, passwordMatches, signAdmin, verifyAdmin } from "./admin-session";

describe("admin session", () => {
  it("accepts its own token until it expires", async () => {
    const t = await signAdmin("s3cret", 1000);
    expect(await verifyAdmin(t, "s3cret", 2000)).toBe(true);
    expect(await verifyAdmin(t, "s3cret", 1000 + ADMIN_TTL_MS)).toBe(false);
  });

  it("refuses another secret, a changed expiry and junk", async () => {
    const t = await signAdmin("s3cret", 1000);
    expect(await verifyAdmin(t, "other", 2000)).toBe(false);
    expect(await verifyAdmin(t.replace(/^\d+/, String(9e15)), "s3cret", 2000)).toBe(false);
    expect(await verifyAdmin("nope", "s3cret")).toBe(false);
    expect(await verifyAdmin(t, undefined)).toBe(false);
  });

  it("matches passwords exactly", async () => {
    expect(await passwordMatches("s3cret", "s3cret")).toBe(true);
    expect(await passwordMatches("s3cre", "s3cret")).toBe(false);
  });
});
