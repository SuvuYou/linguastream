import { describe, expect, it } from "vitest";
import { casePhrases, caseOf, type AnalysedWord } from "../src/grammar/case-phrases.js";
import { renderSample, scoreSample } from "../src/grammar/sample.js";

const w = (i: number, text: string, pos: string, head: number, morph = "", dep = "nk"): AnalysedWord => ({ i, text, pos, head, morph, dep });

describe("case phrases", () => {
  it("reads the case from the morphology", () => {
    expect(caseOf("Case=Acc|Gender=Masc|Number=Sing")).toBe("Acc");
    expect(caseOf("Gender=Masc")).toBeNull();
    expect(caseOf(null)).toBeNull();
  });

  it("groups articles with their noun, takes a preposition along, and says how sure the case is", () => {
    const line = [
      w(0, "Dieser", "DET", 1, "Case=Nom|Gender=Masc|Number=Sing"),
      w(1, "Geruch", "NOUN", 2, "Case=Nom|Gender=Masc|Number=Sing", "sb"),
      w(2, "erinnert", "VERB", 2, "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "ROOT"),
      w(3, "mich", "PRON", 2, "Case=Acc|Number=Sing|Person=1|PronType=Prs", "oa"),
      w(4, "an", "ADP", 2, "", "mo"),
      w(5, "meine", "DET", 6, "Case=Acc|Gender=Fem|Number=Sing"),
      w(6, "Kindheit", "NOUN", 4, "Case=Acc|Gender=Fem|Number=Sing"),
      w(7, "auf", "ADP", 6, "", "mnr"),
      w(8, "dem", "DET", 9, "Case=Dat|Gender=Neut|Number=Sing"),
      w(9, "Land", "NOUN", 7, "Case=Dat|Gender=Neut|Number=Sing"),
      w(10, "mit", "ADP", 2, "", "mo"),
      w(11, "Oma", "NOUN", 10, "Case=Nom|Gender=Fem|Number=Sing"),
      w(12, ".", "PUNCT", 2, "", "punct"),
    ];
    expect(casePhrases(line)).toEqual([
      { words: [0, 1], text: "Dieser Geruch", case: "Nom", solid: false, reason: "parser", cue: null },
      { words: [3], text: "mich", case: "Acc", solid: true, reason: "form", cue: "mich" },
      { words: [4, 5, 6], text: "an meine Kindheit", case: "Acc", solid: false, reason: "parser", cue: null },
      { words: [7, 8, 9], text: "auf dem Land", case: "Dat", solid: true, reason: "form", cue: "dem" },
      { words: [10, 11], text: "mit Oma", case: "Dat", solid: true, reason: "preposition", cue: "mit" },
    ]);
  });

  it("treats an adjective with its own article as a noun", () => {
    const line = [
      w(0, "das", "PRON", 1, "Case=Nom|PronType=Dem", "sb"),
      w(1, "war", "AUX", 1, "VerbForm=Fin", "ROOT"),
      w(2, "das", "DET", 3, "Case=Nom|Gender=Neut|Number=Sing"),
      w(3, "fresheste", "ADJ", 1, "Case=Nom|Degree=Sup", "pd"),
      w(4, "kleine", "ADJ", 5, "Case=Nom"),
      w(5, "Haus", "NOUN", 1, "Case=Nom", "sb"),
    ];
    expect(casePhrases(line).map((p) => p.text)).toEqual(["das", "das fresheste", "kleine Haus"]);
  });

  it("skips nouns without any case and old lines without morphology", () => {
    expect(casePhrases([w(0, "Hallo", "NOUN", 0)])).toEqual([]);
    expect(casePhrases([{ i: 0, text: "Hund", pos: "NOUN" }])).toEqual([]);
  });
});

describe("grammar sample", () => {
  it("lists each line's phrases as checkboxes and counts the ticked ones per reason", () => {
    const markdown = renderSample([
      { text: "Ich sehe den Hund.", words: [w(0, "Ich", "PRON", 1, "Case=Nom"), w(1, "sehe", "VERB", 1), w(2, "den", "DET", 3, "Case=Acc"), w(3, "Hund", "NOUN", 1, "Case=Acc")] },
      { text: "Na ja.", words: [w(0, "Na", "ITJ", 0)] },
    ]);
    expect(markdown).toContain("## 1. Ich sehe den Hund.");
    expect(markdown).toContain("- [ ] NOM solid (form): Ich");
    expect(markdown).toContain("- [ ] AKK probably (parser): den Hund");
    expect(markdown).not.toContain("Na ja");
    const ticked = markdown.replace("- [ ] AKK probably", "- [x] AKK probably");
    expect(scoreSample(ticked)).toEqual({
      phrases: 2,
      wrong: 1,
      byReason: { preposition: { phrases: 0, wrong: 0 }, form: { phrases: 1, wrong: 0 }, parser: { phrases: 1, wrong: 1 } },
    });
  });
});
