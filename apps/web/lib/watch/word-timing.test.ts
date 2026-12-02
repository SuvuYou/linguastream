import type { Line } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { currentWord, wordStarts } from "./word-timing";

const line = (words: [string, number][], end_ms = 2000): Line => ({
  index: 0,
  start_ms: words[0]?.[1] ?? 0,
  end_ms,
  text: words.map(([text]) => text).join(" "),
  translation: null,
  words: words.map(([text, start_ms], i) => ({ i, text, lemma: text, start_ms })),
});

describe("wordStarts", () => {
  it("keeps real word timings", () => {
    expect(wordStarts(line([["Ich", 0], ["fange", 300], ["an.", 700]]))).toEqual([0, 300, 700]);
  });

  it("spreads a line with one start over the line by word length", () => {
    expect(wordStarts(line([["ab", 1000], ["cdef", 1000], ["g", 1000]], 2000))).toEqual([1000, 1300, 1800]);
  });

  it("spreads a run of equal starts up to the next distinct start", () => {
    expect(wordStarts(line([["a", 0], ["b", 0], ["c", 400], ["d", 900]]))).toEqual([0, 200, 400, 900]);
  });

  it("handles an empty line and a line ending before its last start", () => {
    expect(wordStarts(line([]))).toEqual([]);
    expect(wordStarts(line([["a", 500], ["b", 500]], 400))).toEqual([500, 500]);
  });
});

describe("currentWord", () => {
  it("is the last word that has started, -1 before the first", () => {
    const starts = [100, 300, 700];
    expect(currentWord(starts, 50)).toBe(-1);
    expect(currentWord(starts, 100)).toBe(0);
    expect(currentWord(starts, 699)).toBe(1);
    expect(currentWord(starts, 5000)).toBe(2);
  });
});
