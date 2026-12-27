import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AdminApiError,
  AdminEngagementSummary,
  AdminQuestionImport,
  AdminQuestionPage,
  AdminQuizSettings,
  AdminTreasuryEntryPage,
  AdminTreasuryReport,
  AuditPage,
  CompetitionPage,
  MissionPage,
  ShopPage,
  TeamPage,
  adminErrorText,
  adminFetch,
  problemText,
  query,
  UploadedImage,
} from "./api";

const team = { id: "42", name: "Arsenal", persianName: null, persianNamePinned: false, code: "ARS", country: "England", logo: null };

describe("competition page", () => {
  it("reads numbered pages with a total, int32 as number or string", () => {
    const c = { id: "3", name: "Premier League", persianName: null, type: "League", country: "England", logo: null, countryFlag: null, isEnabled: true, priority: "10" };
    const page = CompetitionPage.parse({ items: [c], page: "2", pageSize: 10, totalCount: "31" });
    expect(page.items[0]).toMatchObject({ id: 3, priority: 10 });
    expect([page.page, page.totalCount]).toEqual([2, 31]);
  });
});

describe("shop page", () => {
  it("reads an item with a null look and image, and int64 price as a string", () => {
    const item = { id: "kit-red", slot: "kit", nameEn: "Red kit", nameFa: "لباس قرمز", detailEn: null, detailFa: null, look: null, imageUrl: null, price: "1500", requiredLevel: 3, isActive: true, sortOrder: "2", addedAtUtc: "2026-12-01T00:00:00Z", updatedAtUtc: "2026-12-01T00:00:00Z" };
    const page = ShopPage.parse({ items: [item], page: 1, pageSize: 10, totalCount: "1" });
    expect(page.items[0]).toMatchObject({ price: 1500, sortOrder: 2, look: null });
  });
});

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

describe("daily question schemas", () => {
  it("reads a page of questions and the right option index as a number", () => {
    const q = { id: "q1", text: "کدوم تیم؟", options: ["الف", "ب"], correctOption: "1", isActive: true, createdAtUtc: "2026-12-01T00:00:00Z", updatedAtUtc: "2026-12-01T00:00:00Z" };
    const page = AdminQuestionPage.parse({ items: [q], page: "2", pageSize: 10, total: "31" });
    expect(page.items[0]).toMatchObject({ id: "q1", correctOption: 1, options: ["الف", "ب"] });
    expect([page.page, page.total]).toEqual([2, 31]);
  });

  it("reads settings, import rejections and the engagement summary as strings or numbers", () => {
    expect(AdminQuizSettings.parse({ coinsPerCorrectAnswer: "50", slots: ["09:00", "21:00"], timeZoneId: "Asia/Tehran" }).coinsPerCorrectAnswer).toBe(50);
    const imported = AdminQuestionImport.parse({ imported: "4", rejected: [{ row: "3", reason: "جواب درست نیست" }] });
    expect(imported).toEqual({ imported: 4, rejected: [{ row: 3, reason: "جواب درست نیست" }] });
    const summary = AdminEngagementSummary.parse({ roundsOpened: 3, roundsCompleted: "2", served: "120", answered: 80, correct: 60, rightRate: "0.75", uniquePlayers: "40" });
    expect(summary).toMatchObject({ roundsCompleted: 2, served: 120, rightRate: 0.75, uniquePlayers: 40 });
  });
});

describe("treasury schemas", () => {
  it("reads int64 totals and amounts as numbers or strings, and a null cursor", () => {
    const report = AdminTreasuryReport.parse({
      from: "2026-12-01",
      to: "2026-12-07",
      totalCredited: "15000",
      totalDebited: "5500",
      netChange: "9500",
      entryCount: "4",
      kinds: [{ currency: "coins", kind: "reward", isAppFlow: true, credited: "15000", debited: 0, net: "15000", entryCount: 3 }],
      days: [{ date: "2026-12-07", currency: "coins", credited: "15000", debited: "5500", net: 9500, entryCount: 4 }],
    });
    expect(report).toMatchObject({ totalCredited: 15000, totalDebited: 5500, netChange: 9500, entryCount: 4 });
    expect(report.kinds[0]).toMatchObject({ kind: "reward", isAppFlow: true, net: 15000 });

    const page = AdminTreasuryEntryPage.parse({
      items: [{ id: "7", userId: "u-1", occurredAtUtc: "2026-12-07T10:30:00", currency: "coins", kind: "reward", amount: "-500", balanceAfter: "1000", title: "جایزه", context: null }],
      nextCursor: "7",
    });
    expect(page.items[0]).toMatchObject({ id: 7, amount: -500, balanceAfter: 1000, occurredAtUtc: "2026-12-07T10:30:00Z" });
    expect(page.nextCursor).toBe(7);
    expect(AdminTreasuryEntryPage.parse({ items: [], nextCursor: null }).nextCursor).toBeNull();
  });
});

describe("starter mission schema", () => {
  it("reads a page with int fields sent as strings", () => {
    const page = MissionPage.parse({
      items: [{ id: "m1", titleEn: "t", titleFa: "ت", metric: "m", target: "3", rewardCoins: "1500", sortOrder: "2", isActive: true, createdAtUtc: "2026-12-01T00:00:00", updatedAtUtc: "2026-12-01T00:00:00Z" }],
      page: "1",
      pageSize: "10",
      total: "1",
    });
    expect(page.items[0]).toMatchObject({ target: 3, rewardCoins: 1500, sortOrder: 2, createdAtUtc: "2026-12-01T00:00:00Z" });
    expect(page.total).toBe(1);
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

  it("keeps the backend's reason on a refusal, and maps 409 and 413", async () => {
    respond(400, { title: "One or more validation errors occurred.", errors: { Image: ["The image is missing or longer than 500 characters."] } });
    const e = await adminFetch("banners", { method: "POST", body: {} }).catch((x: AdminApiError) => x);
    expect(e).toMatchObject({ code: "bad_request", status: 400, detail: "The image is missing or longer than 500 characters." });
    expect(adminErrorText(e)).toContain("The image is missing");
    respond(409, { detail: "Changed meanwhile" });
    expect(await code(adminFetch("shop/items/a", { method: "PUT", body: {} }))).toBe("conflict");
    respond(413);
    expect(await code(adminFetch("banners", { method: "POST", body: {} }))).toBe("too_large");
  });

  it("never shows a 5xx body to the admin", async () => {
    respond(500, { detail: "NullReferenceException at Foo.Bar" });
    const e = await adminFetch("admins").catch((x: AdminApiError) => x);
    expect(e).toMatchObject({ code: "server", detail: undefined });
    expect(adminErrorText(e)).not.toContain("NullReference");
  });

  it("sends a FormData as multipart, without forcing a JSON content type", async () => {
    respond(200, { url: "https://cdn.example/banner.webp" });
    const body = new FormData();
    body.append("file", new File(["x"], "a.webp", { type: "image/webp" }));
    expect((await adminFetch("banners/images", { method: "POST", body, schema: UploadedImage })).url).toBe("https://cdn.example/banner.webp");
    const init = vi.mocked(fetch).mock.calls[0][1]!;
    expect(init.body).toBe(body);
    expect(init.headers).toBeUndefined();
  });

  it("accepts a 204 when no schema is asked for", async () => {
    respond(204);
    expect(await adminFetch("me/password", { method: "POST", body: { currentPassword: "a", newPassword: "b" } })).toBeUndefined();
  });
});

describe("problemText", () => {
  it("picks the first readable message", () => {
    expect(problemText({ errors: { A: [], B: ["bad b"] }, title: "x" })).toBe("bad b");
    expect(problemText({ detail: "  nope " })).toBe("nope");
    expect(problemText({ title: "Only a title" })).toBe("Only a title");
    expect(problemText("plain")).toBe("plain");
    expect(problemText(null)).toBeUndefined();
    expect(problemText({ errors: 5 })).toBeUndefined();
  });
});
