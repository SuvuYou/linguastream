import { describe, expect, it } from "vitest";
import { nextFromSearch } from "./next";

describe("nextFromSearch", () => {
  it("keeps a local path, drops a missing one and defuses outside links", () => {
    expect(nextFromSearch("/account")).toBe("/account");
    expect(nextFromSearch(undefined)).toBeNull();
    expect(nextFromSearch("//evil.example")).toBe("/");
  });
});
