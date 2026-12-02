import { describe, expect, it } from "vitest";

import { pageList } from "./paging";

describe("pageList", () => {
  it("shows every page when there are few", () => {
    expect(pageList(1, 1)).toEqual([1]);
    expect(pageList(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
  it("keeps the first, last and neighbours, with gaps", () => {
    expect(pageList(1, 20)).toEqual([1, 2, 3, 4, 5, null, 20]);
    expect(pageList(10, 20)).toEqual([1, null, 9, 10, 11, null, 20]);
    expect(pageList(20, 20)).toEqual([1, null, 16, 17, 18, 19, 20]);
  });
  it("never leaves a gap of one page", () => {
    expect(pageList(4, 8)).toEqual([1, 2, 3, 4, 5, null, 8]);
    expect(pageList(5, 8)).toEqual([1, null, 4, 5, 6, 7, 8]);
  });
});
