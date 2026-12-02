import { describe, expect, it } from "vitest";
import { coverageOf, rankBands } from "./coverage.js";
import type { WordStatus } from "./words.js";

const word = (lemma: string, count: number, rank: number | null, status: WordStatus = "unknown") => ({
  lemma,
  count,
  rank,
  status,
});

describe("coverageOf", () => {
  it("sums word uses, with ignored counted as known", () => {
    expect(
      coverageOf([
        word("der", 40, 1, "known"),
        word("Hamburg", 3, null, "ignored"),
        word("Hafen", 5, 2400, "learning"),
        word("Fischbrötchen", 2, null),
        word("Möwe", 1, 9000),
      ]),
    ).toEqual({ known: 43, learning: 5, unknown: 3 });
  });

  it("is all zero without words", () => {
    expect(coverageOf([])).toEqual({ known: 0, learning: 0, unknown: 0 });
  });
});

describe("rankBands", () => {
  it("groups words in bands of 500, most used first, unranked words last", () => {
    const bands = rankBands([
      word("Möwe", 1, 9000),
      word("sein", 12, 2),
      word("Fischbrötchen", 2, null),
      word("der", 40, 1),
      word("Hafen", 5, 501),
      word("Schiff", 5, 500),
      word("Alster", 4, null),
      word("Boot", 5, 980),
    ]);
    expect(bands.map(({ from, to, words }) => [from, to, words.map((w) => w.lemma)])).toEqual([
      [1, 500, ["der", "sein", "Schiff"]],
      [501, 1000, ["Boot", "Hafen"]],
      [8501, 9000, ["Möwe"]],
      [null, null, ["Alster", "Fischbrötchen"]],
    ]);
  });

  it("has no unranked group when every word is ranked", () => {
    expect(rankBands([word("der", 1, 1)]).map((b) => b.from)).toEqual([1]);
    expect(rankBands([])).toEqual([]);
  });
});
