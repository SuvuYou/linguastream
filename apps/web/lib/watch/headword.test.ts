import type { DictionaryEntry } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { firstIpa, syllabified } from "./headword";

const entry = (syllables: string[], ipa: string[] = []): DictionaryEntry => ({
  word: "anfangen",
  pos: "verb",
  gender: null,
  plural: null,
  flags: [],
  senses: [],
  ipa,
  syllables,
});

describe("headword", () => {
  it("adds syllable dots only when the syllables spell the word", () => {
    expect(syllabified("anfangen", [entry(["an", "fan", "gen"])])).toBe("an·fan·gen");
    expect(syllabified("Anfang", [entry(["an", "fang"])])).toBe("An·fang");
    expect(syllabified("anfangen", [entry(["an", "fangen", "x"])])).toBe("anfangen");
    expect(syllabified("Hund", [entry(["Hund"])])).toBe("Hund");
    expect(syllabified("Hund", [])).toBe("Hund");
  });

  it("takes the first entry's first IPA", () => {
    expect(firstIpa([entry([], ["/ˈanˌfaŋən/", "[ˈanˌfaŋən]"])])).toBe("/ˈanˌfaŋən/");
    expect(firstIpa([entry([])])).toBeNull();
    expect(firstIpa([])).toBeNull();
  });
});
