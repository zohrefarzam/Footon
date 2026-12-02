import { describe, expect, it } from "vitest";

import { matchesUser } from "@/components/admin/users-admin";
import { upsert } from "./store";
import { ADMIN_USERS } from "./users";

describe("admin helpers", () => {
  it("upsert replaces by id, appends new ones", () => {
    const rows = [{ id: "a", v: 1 }];
    expect(upsert(rows, { id: "a", v: 2 })).toEqual([{ id: "a", v: 2 }]);
    expect(upsert(rows, { id: "b", v: 3 })).toHaveLength(2);
  });

  it("finds users by name, phone in Persian digits, or Telegram id", () => {
    const sara = ADMIN_USERS.find((u) => u.id === "u-sara")!;
    expect(matchesUser(sara, "سارا")).toBe(true);
    expect(matchesUser(sara, "۰۹۱۲۱۲")).toBe(true);
    expect(matchesUser(sara, "SARA_M")).toBe(true);
    expect(matchesUser(sara, "رضا")).toBe(false);
  });
});
