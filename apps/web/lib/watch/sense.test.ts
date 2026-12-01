import type { WordLookup } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { contextGloss, isPicked, pickedSense, senseCount } from "./sense";

const sense = (gloss: string) => ({ gloss, glosses: [gloss], tags: [], example: null, example_en: null });
const lookup = {
  entries: [
    { word: "aber", pos: "adv", gender: null, plural: null, flags: [], senses: [sense("again")] },
    { word: "aber", pos: "conj", gender: null, plural: null, flags: [], senses: [sense("but; however (contrast)"), sense("really")] },
  ],
} as unknown as WordLookup;

describe("sense helpers", () => {
  it("finds the picked sense and its short gloss", () => {
    const pick = { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: null, source: "user" as const };
    expect(pickedSense(lookup, pick)?.gloss).toBe("but; however (contrast)");
    expect(contextGloss(lookup, pick)).toBe("but");
    expect(contextGloss(lookup, { ...pick, gloss: "але", source: "ai" })).toBe("але");
    expect(contextGloss(lookup, { ...pick, source: "single" })).toBeNull();
    expect(contextGloss(lookup, null)).toBeNull();
    expect(pickedSense(lookup, { ...pick, entry_pos: "noun" })).toBeNull();
  });

  it("matches a sense by entry and index, and counts senses", () => {
    const pick = { entry_word: "aber", entry_pos: "conj", sense_index: 1, gloss: null, source: "ai" as const };
    expect(isPicked(pick, "aber", "conj", 1)).toBe(true);
    expect(isPicked(pick, "aber", "conj", 0)).toBe(false);
    expect(isPicked(null, "aber", "conj", 1)).toBe(false);
    expect(senseCount(lookup)).toBe(3);
    expect(senseCount(undefined)).toBe(0);
  });
});
