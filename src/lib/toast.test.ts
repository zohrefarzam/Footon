import { beforeEach, describe, expect, it } from "vitest";

import { showToast, useToast } from "./toast";

describe("toast store", () => {
  beforeEach(() => useToast.setState({ current: null, seq: 0 }));

  it("replaces the current toast with the next one", () => {
    showToast("اولی");
    showToast("دومی");
    expect(useToast.getState().current).toEqual({ id: 2, text: "دومی" });
  });

  it("ignores a stale dismiss and clears the open toast", () => {
    showToast("بمون");
    useToast.getState().dismiss(99);
    expect(useToast.getState().current?.text).toBe("بمون");
    useToast.getState().dismiss(1);
    expect(useToast.getState().current).toBeNull();
  });
});
