import { describe, expect, it } from "vitest";
import { UpdateVocabularyWord, getVocabularyWordRoute, updateVocabularyWordRoute } from "./vocabulary.js";

describe("vocabulary word contracts", () => {
  it("reads and patches one word by id", () => {
    expect([getVocabularyWordRoute.method, getVocabularyWordRoute.path]).toEqual(["GET", "/api/vocabulary/words/:wordId"]);
    expect(updateVocabularyWordRoute.method).toBe("PATCH");
    expect(getVocabularyWordRoute.params!.safeParse({ wordId: "nope" }).success).toBe(false);
  });

  it("trims texts and allows clearing them", () => {
    expect(UpdateVocabularyWord.parse({ own_translation: "  absolutely ", note: null })).toEqual({
      own_translation: "absolutely",
      note: null,
    });
    expect(
      UpdateVocabularyWord.parse({
        sense_translation: { entry_word: "aber", entry_pos: "adv", sense_index: 1, gloss: "again", text: null },
      }).sense_translation?.text,
    ).toBeNull();
  });

  it("rejects an empty update and too long texts", () => {
    expect(UpdateVocabularyWord.safeParse({}).success).toBe(false);
    expect(UpdateVocabularyWord.safeParse({ own_translation: "x".repeat(201) }).success).toBe(false);
    expect(UpdateVocabularyWord.safeParse({ note: "x".repeat(2001) }).success).toBe(false);
  });
});
