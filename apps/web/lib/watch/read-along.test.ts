import { describe, expect, it } from "vitest";
import { dimmed, spokenClass } from "./read-along";

describe("read-along", () => {
  it("gives each style its mark, with a thinner underline in the transcript", () => {
    expect(spokenClass("underline", "subtitle")).toContain("decoration-[3px]");
    expect(spokenClass("underline", "transcript")).toContain("decoration-2");
    expect(spokenClass("highlighter", "subtitle")).toContain("bg-(color:--spoken)/25");
    expect(spokenClass("fill", "transcript")).toContain("text-(color:--spoken)");
    expect(spokenClass("focus", "subtitle")).toBe("");
  });

  it("dims only in focus style, only other words, and only once a word is spoken", () => {
    expect(dimmed("focus", 1, 0)).toBe(true);
    expect(dimmed("focus", 1, 1)).toBe(false);
    expect(dimmed("focus", -1, 0)).toBe(false);
    expect(dimmed("underline", 1, 0)).toBe(false);
  });
});
