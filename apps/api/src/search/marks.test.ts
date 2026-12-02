import { exactMarks, headlineMarks, wordMarks } from "./marks";
import { MARK_END, MARK_START } from "./search.sql";

const mark = (s: string) => s.replaceAll("[", MARK_START).replaceAll("]", MARK_END);

describe("headlineMarks", () => {
  it("turns the headline's markers into ranges of the plain text", () => {
    const text = "Ich hatte keine Ahnung, was mich erwartet.";
    const ranges = headlineMarks(mark("Ich hatte [keine] [Ahnung], was mich erwartet."));
    expect(ranges.map(({ start, end }) => text.slice(start, end))).toEqual(["keine", "Ahnung"]);
  });

  it("counts characters outside the basic plane once per code unit", () => {
    expect(headlineMarks(mark("😀 [Hafen]"))).toEqual([{ start: 3, end: 8 }]);
  });

  it("has no ranges without markers", () => {
    expect(headlineMarks("Gar nichts.")).toEqual([]);
  });
});

describe("wordMarks", () => {
  it("marks every word with one of the lemmas, without its punctuation", () => {
    const text = "Wir fangen am Hafen an, (Hafen!)";
    const words = [
      { i: 0, text: "Wir", start_ms: 0, lemma: "wir", pos: "PRON" },
      { i: 1, text: "fangen", start_ms: 0, lemma: "anfangen", pos: "VERB" },
      { i: 2, text: "am", start_ms: 0, lemma: "an", pos: "ADP" },
      { i: 3, text: "Hafen", start_ms: 0, lemma: "Hafen", pos: "NOUN" },
      { i: 4, text: "an,", start_ms: 0, lemma: "anfangen", pos: "ADP", particle_of: 1 },
      { i: 5, text: "(Hafen!)", start_ms: 0, lemma: "Hafen", pos: "NOUN" },
    ];
    const ranges = wordMarks(text, words, new Set(["anfangen"]));
    expect(ranges.map(({ start, end }) => text.slice(start, end))).toEqual(["fangen", "an"]);
    const harbour = wordMarks(text, words, new Set(["Hafen"]));
    expect(harbour).toEqual([{ start: 14, end: 19 }, { start: 25, end: 30 }]);
  });
});

describe("exactMarks", () => {
  it("marks whole words in any case, phrases across punctuation", () => {
    expect(exactMarks("Die Katze, die schläft. Diese nicht.", "die")).toEqual([
      { start: 0, end: 3 },
      { start: 11, end: 14 },
    ]);
    expect(exactMarks("Die Katze, die Grüße.", "die grüße")).toEqual([{ start: 11, end: 20 }]);
    expect(exactMarks("Nichts.", "!!")).toEqual([]);
  });
});
