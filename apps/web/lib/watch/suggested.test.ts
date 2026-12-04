import type { PackWord, WordStatus } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { SUGGESTED_LIMIT, suggestedWords } from "./suggested";

const word = (lemma: string, count: number, rank: number | null, status: WordStatus = "unknown"): PackWord => ({
  lemma,
  count,
  rank,
  status,
  gloss: null,
  pos: null,
  gender: null,
  plural: null,
  flags: [],
  gloss_language: null,
  source: null,
  parts: [],
  own_translation: null,
});

describe("suggestedWords", () => {
  it("keeps unknown words ranked within the limit, most used first, then by rank", () => {
    const words = [
      word("Hafen", 3, 2810),
      word("anfangen", 3, 312),
      word("Wecker", 5, 3870),
      word("ruhig", 9, 700, "learning"),
      word("sein", 20, 3, "known"),
      word("Hamburg", 4, null),
      word("Franzbrötchen", 2, 18_000),
      word("Gleis", 1, 5000),
      word("selten", 1, 5001),
      word("egal", 6, 900, "ignored"),
    ];
    expect(suggestedWords(words).map((w) => w.lemma)).toEqual(["Wecker", "anfangen", "Hafen", "Gleis"]);
  });

  it("stops at the limit and is empty without words", () => {
    const many = Array.from({ length: 12 }, (_, i) => word(`w${i}`, 12 - i, 100 + i));
    expect(suggestedWords(many)).toHaveLength(SUGGESTED_LIMIT);
    expect(suggestedWords([])).toEqual([]);
  });
});
