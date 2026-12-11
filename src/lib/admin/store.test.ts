import { describe, expect, it } from "vitest";

import { upsert } from "./store";

describe("admin helpers", () => {
  it("upsert replaces by id, appends new ones", () => {
    const rows = [{ id: "a", v: 1 }];
    expect(upsert(rows, { id: "a", v: 2 })).toEqual([{ id: "a", v: 2 }]);
    expect(upsert(rows, { id: "b", v: 3 })).toHaveLength(2);
  });
});
