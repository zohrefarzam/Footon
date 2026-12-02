import { afterEach, describe, expect, it, vi } from "vitest";

import { AdminApiError, AuditPage, TeamPage, adminFetch, query } from "./api";

const team = { id: "42", name: "Arsenal", persianName: null, persianNamePinned: false, code: "ARS", country: "England", logo: null };

describe("admin api schemas", () => {
  it("reads int32 fields sent as numbers or strings, and a null cursor", () => {
    const page = TeamPage.parse({ teams: [team, { ...team, id: 7 }], nextAfterId: "7" });
    expect(page.teams.map((t) => t.id)).toEqual([42, 7]);
    expect(page.nextAfterId).toBe(7);
    expect(TeamPage.parse({ teams: [], nextAfterId: null }).nextAfterId).toBeNull();
  });

  it("refuses an unknown audit outcome", () => {
    const action = { id: "a", adminId: "b", adminUsername: "root", command: "SetPersianName", permission: null, target: null, payload: null, outcome: "Succeeded", error: null, durationMs: "12", occurredAtUtc: "2026-12-01T10:00:00Z" };
    expect(AuditPage.parse({ actions: [action], nextAfterId: null }).actions[0].durationMs).toBe(12);
    expect(AuditPage.safeParse({ actions: [{ ...action, outcome: "Maybe" }], nextAfterId: null }).success).toBe(false);
  });

  it("builds a query string without empty values", () => {
    expect(query({ search: "", missingPersianOnly: true, afterId: null, limit: 25 })).toBe("?missingPersianOnly=true&limit=25");
    expect(query({ a: undefined })).toBe("");
  });
});

describe("adminFetch", () => {
  afterEach(() => vi.unstubAllGlobals());
  const respond = (status: number, body?: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), { status })));
  const code = (p: Promise<unknown>) => p.then(() => "ok", (e: AdminApiError) => e.code);

  it("goes through this app's /api/admin door and parses the body", async () => {
    respond(200, { teams: [team], nextAfterId: null });
    const page = await adminFetch("teams?limit=1", { schema: TeamPage });
    expect(page.teams[0].id).toBe(42);
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe("/api/admin/teams?limit=1");
  });

  it("maps failures to codes", async () => {
    respond(401);
    expect(await code(adminFetch("me"))).toBe("unauthorized");
    respond(403);
    expect(await code(adminFetch("admins"))).toBe("forbidden");
    respond(502);
    expect(await code(adminFetch("admins"))).toBe("offline");
    respond(500);
    expect(await code(adminFetch("admins"))).toBe("server");
    respond(200, { nope: true });
    expect(await code(adminFetch("teams", { schema: TeamPage }))).toBe("invalid_response");
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("down"))));
    expect(await code(adminFetch("me"))).toBe("offline");
  });

  it("accepts a 204 when no schema is asked for", async () => {
    respond(204);
    expect(await adminFetch("me/password", { method: "POST", body: { currentPassword: "a", newPassword: "b" } })).toBeUndefined();
  });
});
