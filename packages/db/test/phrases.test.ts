import { describe, expect, it } from "vitest";
import { buildPhraseIndex, matchPhrase, type PhraseLine, type PhraseWord } from "../src/dictionary/phrases.js";

const INDEX = buildPhraseIndex([
  { text: "Angst haben", gloss: "to be afraid" },
  { text: "Bescheid sagen", gloss: "to let someone know" },
  { text: "jemandem Bescheid geben", gloss: "to inform someone" },
  { text: "zur Verfügung stellen", gloss: "to make available" },
  { text: "sich Sorgen machen", gloss: "to worry" },
  { text: "Sorgen haben", gloss: "to have worries" },
  { text: "in Frage kommen", gloss: "to be an option" },
  { text: "auf den Keks gehen", gloss: "to get on someone's nerves" },
  { text: "Schwein", gloss: null },
]);

let n = 0;
const word = (text: string, lemma: string, pos = "NOUN"): PhraseWord => ({ i: n++, text, lemma, pos });
const line = (index: number, ...words: PhraseWord[]): PhraseLine => ({ index, words });

const at = (l: PhraseLine, text: string) => {
  const found = l.words.find((w) => w.text.replace(/[.,?]/g, "") === text)!;
  return { line_index: l.index, i: found.i, text: found.text };
};

describe("verb phrases", () => {
  it("finds Angst haben from either word", () => {
    const l = line(3, word("Ich", "ich", "PRON"), word("habe", "haben", "AUX"), word("keine", "kein", "DET"), word("Angst.", "Angst"));
    expect(matchPhrase(INDEX, at(l, "Angst"), [l])).toEqual({ text: "Angst haben", gloss: "to be afraid", words: [at(l, "habe"), at(l, "Angst")] });
    expect(matchPhrase(INDEX, at(l, "habe"), [l])?.text).toBe("Angst haben");
    expect(matchPhrase(INDEX, at(l, "keine"), [l])).toBeNull();
  });

  it("finds a phrase across a neighbouring line and ignores slot words", () => {
    const a = line(4, word("Gib", "geben", "VERB"), word("mir", "ich", "PRON"));
    const b = line(5, word("Bescheid,", "Bescheid"), word("okay?", "okay", "ADV"));
    expect(matchPhrase(INDEX, at(b, "Bescheid"), [a, b])).toEqual({
      text: "jemandem Bescheid geben",
      gloss: "to inform someone",
      words: [at(a, "Gib"), at(b, "Bescheid")],
    });
  });

  it("reads contractions as their parts", () => {
    const l = line(0, word("Wir", "wir", "PRON"), word("stellen", "stellen", "VERB"), word("das", "der", "PRON"), word("zur", "zu", "ADP"), word("Verfügung.", "Verfügung"));
    expect(matchPhrase(INDEX, at(l, "Verfügung"), [l])?.words).toEqual([at(l, "stellen"), at(l, "zur"), at(l, "Verfügung")]);
  });

  it("needs the verb to be used as a verb and every other word present", () => {
    const noun = line(0, word("Die", "der", "DET"), word("Angst", "Angst"), word("Haben", "Haben", "NOUN"));
    expect(matchPhrase(INDEX, at(noun, "Angst"), [noun])).toBeNull();
    const missing = line(1, word("Das", "der", "PRON"), word("kommt", "kommen", "VERB"), word("in", "in", "ADP"), word("Ordnung", "Ordnung"));
    expect(matchPhrase(INDEX, at(missing, "kommt"), [missing])).toBeNull();
  });

  it("prefers the phrase with more matched words, then the longer one", () => {
    const l = line(0, word("Mach", "machen", "VERB"), word("dir", "du", "PRON"), word("keine", "kein", "DET"), word("Sorgen", "Sorge"), word("haben", "haben", "AUX"));
    expect(matchPhrase(INDEX, at(l, "Sorgen"), [l])?.text).toBe("sich Sorgen machen");
  });

  it("keeps fixed articles optional and skips one-word or verbless entries", () => {
    const l = line(0, word("Das", "der", "PRON"), word("geht", "gehen", "VERB"), word("mir", "ich", "PRON"), word("auf", "auf", "ADP"), word("den", "der", "DET"), word("Keks", "Keks"));
    expect(matchPhrase(INDEX, at(l, "Keks"), [l])?.words).toEqual([at(l, "geht"), at(l, "auf"), at(l, "Keks")]);
    expect(INDEX.byPart.has("schwein")).toBe(false);
  });
});

describe("phrase sample", () => {
  it("lists each line's phrases once as checkboxes and counts the ticked ones", async () => {
    const { renderPhraseSample, scorePhraseSample } = await import("../src/dictionary/phrase-sample.js");
    const l = line(2, word("Ich", "ich", "PRON"), word("habe", "haben", "AUX"), word("Angst.", "Angst"));
    const empty = line(9, word("Hallo", "hallo", "INTJ"));
    const markdown = renderPhraseSample(INDEX, [
      { text: "Ich habe Angst.", index: 2, lines: [l] },
      { text: "Hallo", index: 9, lines: [empty] },
    ]);
    expect(markdown.match(/- \[ \] PHRASE Angst haben \(habe … Angst\.\)/g)).toHaveLength(1);
    expect(markdown).not.toContain("Hallo\n");
    expect(markdown).toContain("Lines checked: 2; lines with a phrase: 1.");
    expect(scorePhraseSample(markdown.replace("- [ ] PHRASE", "- [x] PHRASE"))).toEqual({ phrases: 1, wrong: 1 });
  });
});
