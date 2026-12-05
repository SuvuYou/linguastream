import { describe, expect, it } from "vitest";
import { wordMarks } from "../search/marks";
import { connectionWords } from "./connection-words";

const row = {
  line: {
    words: [
      { i: 10, text: "Ich", start_ms: 0, lemma: "ich", pos: "PRON" },
      { i: 11, text: "fiel", start_ms: 100, lemma: "hinfallen", pos: "VERB" },
    ],
  },
  nextLine: {
    words: [
      { i: 12, text: "hin.", start_ms: 0, lemma: "hinfallen", pos: "ADP", particle_of: 11 },
      { i: 13, text: "Das", start_ms: 100, lemma: "der", pos: "PRON" },
    ],
  },
};

describe("connectionWords", () => {
  it("joins the words of both lines and leaves out particles unless asked", () => {
    expect(connectionWords(row).map((w) => w.text)).toEqual(["Ich", "fiel", "Das"]);
    expect(connectionWords(row, { particles: true }).map((w) => w.text)).toEqual(["Ich", "fiel", "hin.", "Das"]);
    expect(connectionWords({ line: row.line, nextLine: null }).map((w) => w.text)).toEqual(["Ich", "fiel"]);
    expect(connectionWords({ line: null })).toEqual([]);
  });

  it("highlights the verb half in a sentence joined from two lines", () => {
    const sentence = "Ich fiel hin. Das war's.";
    expect(wordMarks(sentence, connectionWords(row), new Set(["hinfallen"]))).toEqual([{ start: 4, end: 8 }]);
  });
});
