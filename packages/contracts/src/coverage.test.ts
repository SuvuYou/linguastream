import { describe, expect, it } from "vitest";
import { coverageOf, knownPercent, rankBandOf, rankBands } from "./coverage.js";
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

describe("knownPercent", () => {
  it("rounds the known share of word uses, and has none without words", () => {
    expect(knownPercent({ known: 43, learning: 5, unknown: 3 })).toBe(84);
    expect(knownPercent({ known: 0, learning: 0, unknown: 0 })).toBeNull();
  });
});

describe("rankBandOf", () => {
  it("uses steps of 500 up to 4 000, 1 000 up to 8 000, 2 000 up to 16 000, then one open band", () => {
    expect(rankBandOf(1)).toEqual({ from: 1, to: 500 });
    expect(rankBandOf(500)).toEqual({ from: 1, to: 500 });
    expect(rankBandOf(501)).toEqual({ from: 501, to: 1000 });
    expect(rankBandOf(4000)).toEqual({ from: 3501, to: 4000 });
    expect(rankBandOf(4001)).toEqual({ from: 4001, to: 5000 });
    expect(rankBandOf(8000)).toEqual({ from: 7001, to: 8000 });
    expect(rankBandOf(8001)).toEqual({ from: 8001, to: 10000 });
    expect(rankBandOf(16000)).toEqual({ from: 14001, to: 16000 });
    expect(rankBandOf(16001)).toEqual({ from: 16001, to: null });
    expect(rankBandOf(90000)).toEqual({ from: 16001, to: null });
  });
});

describe("rankBands", () => {
  it("groups words in rank bands, most used first, unranked words last", () => {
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
      [8001, 10000, ["Möwe"]],
      [null, null, ["Alster", "Fischbrötchen"]],
    ]);
  });

  it("has no unranked group when every word is ranked", () => {
    expect(rankBands([word("der", 1, 1)]).map((b) => b.from)).toEqual([1]);
    expect(rankBands([])).toEqual([]);
  });
});
