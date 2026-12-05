import { describe, expect, it } from "vitest";
import { CARD_SECTIONS, CardLayout, DEFAULT_CARD_LAYOUT, cardLayoutOf } from "./card-layout.js";

describe("card layout", () => {
  it("starts as today's card: every section shown but the dictionary example", () => {
    expect(DEFAULT_CARD_LAYOUT.filter((row) => !row.shown).map((row) => row.section)).toEqual(["example"]);
    expect(DEFAULT_CARD_LAYOUT.map((row) => row.section)).toEqual(["clip", "sentence", "grammar", "translation", "note", "meanings", "example"]);
    expect(CardLayout.safeParse(DEFAULT_CARD_LAYOUT).success).toBe(true);
    expect(new Set(DEFAULT_CARD_LAYOUT.map((row) => row.section))).toEqual(new Set(CARD_SECTIONS));
  });

  it("needs every section exactly once, in any order", () => {
    const reversed = [...DEFAULT_CARD_LAYOUT].reverse();
    expect(CardLayout.safeParse(reversed).success).toBe(true);
    expect(CardLayout.safeParse(DEFAULT_CARD_LAYOUT.slice(1)).success).toBe(false);
    expect(CardLayout.safeParse([...DEFAULT_CARD_LAYOUT.slice(1), DEFAULT_CARD_LAYOUT[1]]).success).toBe(false);
    expect(CardLayout.safeParse([...DEFAULT_CARD_LAYOUT.slice(1), { section: "image", shown: true }]).success).toBe(false);
  });

  it("reads stored JSON, or null for anything broken", () => {
    expect(cardLayoutOf(DEFAULT_CARD_LAYOUT)).toEqual(DEFAULT_CARD_LAYOUT);
    expect(cardLayoutOf(null)).toBeNull();
    expect(cardLayoutOf([{ section: "clip" }])).toBeNull();
  });
});
