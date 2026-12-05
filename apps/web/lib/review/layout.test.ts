import { DEFAULT_CARD_LAYOUT } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { moveSection, shownOn, toggleSection } from "./layout";

describe("card layout helpers", () => {
  it("splits the shown sections by side, in layout order", () => {
    expect(shownOn(DEFAULT_CARD_LAYOUT, "front")).toEqual(["clip", "sentence"]);
    expect(shownOn(DEFAULT_CARD_LAYOUT, "back")).toEqual(["grammar", "translation", "note", "meanings"]);
    const moved = moveSection(moveSection(DEFAULT_CARD_LAYOUT, "note", 0), "sentence", 0);
    expect(shownOn(moved, "front")).toEqual(["sentence", "clip"]);
    expect(shownOn(moved, "back")).toEqual(["note", "grammar", "translation", "meanings"]);
  });

  it("moves a section and ignores moves out of range", () => {
    expect(moveSection(DEFAULT_CARD_LAYOUT, "example", 1).map((row) => row.section)).toEqual([
      "clip",
      "example",
      "sentence",
      "grammar",
      "translation",
      "note",
      "meanings",
    ]);
    expect(moveSection(DEFAULT_CARD_LAYOUT, "clip", -1)).toBe(DEFAULT_CARD_LAYOUT);
    expect(moveSection(DEFAULT_CARD_LAYOUT, "example", 7)).toBe(DEFAULT_CARD_LAYOUT);
  });

  it("shows and hides a section without moving it", () => {
    const next = toggleSection(toggleSection(DEFAULT_CARD_LAYOUT, "clip", false), "example", true);
    expect(shownOn(next, "front")).toEqual(["sentence"]);
    expect(shownOn(next, "back")).toContain("example");
    expect(next.map((row) => row.section)).toEqual(DEFAULT_CARD_LAYOUT.map((row) => row.section));
  });
});
