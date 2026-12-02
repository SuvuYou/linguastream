import { describe, expect, it } from "vitest";
import { pageSlots } from "./pages";

describe("pageSlots", () => {
  it("lists every page when there are few", () => {
    expect(pageSlots(0, 1)).toEqual([0]);
    expect(pageSlots(3, 7)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("keeps the first, last and the pages around the current one, with gaps", () => {
    expect(pageSlots(0, 20)).toEqual([0, 1, 2, 3, "gap", 19]);
    expect(pageSlots(9, 20)).toEqual([0, "gap", 8, 9, 10, "gap", 19]);
    expect(pageSlots(19, 20)).toEqual([0, "gap", 16, 17, 18, 19]);
  });
});
