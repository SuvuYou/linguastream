import type { StoredWord } from "../processing/analyse/analyse";
import { finiteVerbs, isPronoun, lineGrammar, looksLikeNoun, splitEnding, verbPosition, type NounInfo } from "./grammar";

const w = (i: number, text: string, pos: string, head: number, dep: string, morph = "", lemma?: string, extra: Partial<StoredWord> = {}): StoredWord => ({
  i,
  text,
  start_ms: i * 100,
  pos,
  head,
  dep,
  morph,
  lemma: lemma ?? text,
  ...extra,
});

const LINE: StoredWord[] = [
  w(0, "Dieser", "DET", 1, "nk", "Case=Nom|Gender=Masc|Number=Sing", "dieser"),
  w(1, "Geruch", "NOUN", 2, "sb", "Case=Nom|Gender=Masc|Number=Sing"),
  w(2, "erinnert", "VERB", 2, "ROOT", "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin", "erinnern"),
  w(3, "mich", "PRON", 2, "oa", "Case=Acc|Number=Sing|Person=1|PronType=Prs", "ich"),
  w(4, "an", "ADP", 2, "mo", "", "an"),
  w(5, "meine", "DET", 6, "nk", "Case=Acc|Gender=Fem|Number=Sing", "mein"),
  w(6, "Kindheit", "NOUN", 4, "nk", "Case=Acc|Gender=Fem|Number=Sing"),
  w(7, "Ah,", "NOUN", 2, "mo", "Case=Nom|Number=Sing", "Ah"),
  w(8, "legit", "PROPN", 2, "oa", "Case=Acc|Number=Sing"),
  w(9, ".", "PUNCT", 2, "punct", "", "."),
];

const NOUNS = new Map<string, NounInfo>([
  ["Geruch", { gender: "m" }],
  ["Kindheit", { gender: "f" }],
]);

describe("line grammar", () => {
  it("builds phrases, drops stray one-word parser chips, adds genders and the finite verb", () => {
    expect(lineGrammar(4, LINE, NOUNS)).toEqual({
      line_index: 4,
      words: LINE.map((x) => ({ i: x.i, text: x.text, gender: x.text === "Geruch" ? "m" : x.text === "Kindheit" ? "f" : null })),
      phrases: [
        { words: [0, 1], case: "Nom", solid: false, reason: "parser", cue: null, gender: "m", plural: false },
        { words: [3], case: "Acc", solid: true, reason: "form", cue: "mich", gender: null, plural: false },
        { words: [4, 5, 6], case: "Acc", solid: false, reason: "parser", cue: null, gender: "f", plural: false },
      ],
      verbs: [{ i: 2, person: 3, number: "sing", stem: "erinner", ending: "t", position: "second", particle: null }],
    });
  });

  it("keeps a one-word parser chip the dictionary knows as a noun, and personal pronouns", () => {
    const line = [w(0, "Hunde", "NOUN", 1, "sb", "Case=Nom|Number=Plur", "Hund"), w(1, "bellen", "VERB", 1, "ROOT", "Number=Plur|Person=3|VerbForm=Fin"), w(2, "sie", "PRON", 1, "oa", "Case=Acc|PronType=Prs")];
    const grammar = lineGrammar(0, line, new Map([["Hund", { gender: "m" }]]));
    expect(grammar.phrases.map((p) => p.words)).toEqual([[0], [2]]);
    expect(grammar.phrases[0]).toMatchObject({ gender: null, plural: true });
  });

  it("keeps real pronouns of every kind and drops words the parser only took for one", () => {
    const line = [
      w(0, "Man", "PRON", 1, "sb", "Case=Nom|PronType=Ind"),
      w(1, "sieht", "VERB", 1, "ROOT", "Number=Sing|Person=3|VerbForm=Fin", "sehen"),
      w(2, "das", "PRON", 1, "oa", "Case=Acc|PronType=Dem"),
      w(3, "Wieso?", "PRON", 1, "mo", "Case=Nom"),
      w(4, "nee", "PRON", 1, "mo", "Case=Nom"),
    ];
    expect(lineGrammar(0, line, new Map()).phrases).toEqual([
      expect.objectContaining({ words: [0], case: "Nom", solid: true, reason: "form", cue: "Man" }),
      expect.objectContaining({ words: [2], case: "Acc", solid: false }),
    ]);
    expect(isPronoun("Dieser,")).toBe(true);
    expect(isPronoun("ah")).toBe(false);
  });

  it("keeps a capitalised noun the dictionary doesn't know, like a misheard or new compound", () => {
    const line = [w(0, "Transportmittteel", "NOUN", 1, "oa", "Case=Acc|Number=Sing"), w(1, "benutzt", "VERB", 1, "ROOT", "VerbForm=Fin"), w(2, "z.B.", "NOUN", 1, "mo", "Case=Acc")];
    expect(lineGrammar(0, line, new Map()).phrases.map((p) => p.words)).toEqual([[0]]);
    expect(looksLikeNoun("Wieso?")).toBe(false);
    expect(looksLikeNoun("E-Scooter,")).toBe(true);
    expect(looksLikeNoun("telefonieren")).toBe(false);
  });

  it("takes the gender from the dictionary when the morphology has none", () => {
    const line = [w(0, "den", "DET", 1, "nk", "Case=Acc", "der"), w(1, "Hund", "NOUN", 2, "oa", "Case=Acc", "Hund"), w(2, "sehe", "VERB", 2, "ROOT", "VerbForm=Fin")];
    expect(lineGrammar(0, line, new Map([["Hund", { gender: "m" }]])).phrases[0]).toMatchObject({ gender: "m", plural: false });
  });

  it("answers empty lists for a line without analysis", () => {
    expect(lineGrammar(1, [{ i: 0, text: "Hallo", start_ms: 0 }], new Map())).toEqual({
      line_index: 1,
      words: [{ i: 0, text: "Hallo", gender: null }],
      phrases: [],
      verbs: [],
    });
  });
});

describe("verb ending", () => {
  it("splits regular endings off the lemma's stem, also after a separable particle", () => {
    expect(splitEnding("erinnert", "erinnern")).toEqual({ stem: "erinner", ending: "t" });
    expect(splitEnding("arbeitest", "arbeiten")).toEqual({ stem: "arbeit", ending: "est" });
    expect(splitEnding("Machen", "machen")).toEqual({ stem: "Mach", ending: "en" });
    expect(splitEnding("kaufe", "einkaufen", "ein")).toEqual({ stem: "kauf", ending: "e" });
  });

  it("doesn't split irregular forms", () => {
    expect(splitEnding("ist", "sein")).toEqual({ stem: null, ending: null });
    expect(splitEnding("fängt", "anfangen", "an")).toEqual({ stem: null, ending: null });
    expect(splitEnding("hat", "haben")).toEqual({ stem: null, ending: null });
    expect(splitEnding("geht", undefined)).toEqual({ stem: null, ending: null });
  });
});

describe("verb position and particles", () => {
  it("marks second position, end of a clause with a conjunction, and first position", () => {
    expect(verbPosition(LINE, LINE[2]!)).toBe("second");
    const sub = [
      w(0, "weil", "SCONJ", 2, "cp"),
      w(1, "ich", "PRON", 2, "sb", "Case=Nom|PronType=Prs"),
      w(2, "komme", "VERB", 2, "ROOT", "Number=Sing|Person=1|VerbForm=Fin", "kommen"),
    ];
    expect(verbPosition(sub, sub[2]!)).toBe("end");
    const question = [w(0, "Kommst", "VERB", 0, "ROOT", "Number=Sing|Person=2|VerbForm=Fin", "kommen"), w(1, "du", "PRON", 0, "sb", "Case=Nom|PronType=Prs")];
    expect(verbPosition(question, question[0]!)).toBe("first");
  });

  it("links a separable verb to its particle and skips the particle itself", () => {
    const line = [
      w(0, "Wir", "PRON", 1, "sb", "Case=Nom|PronType=Prs", "wir"),
      w(1, "fangen", "VERB", 1, "ROOT", "Number=Plur|Person=1|VerbForm=Fin", "anfangen"),
      w(2, "jetzt", "ADV", 1, "mo"),
      w(3, "an", "ADP", 1, "svp", "", "anfangen", { particle_of: 1 }),
    ];
    expect(finiteVerbs(line)).toEqual([
      { i: 1, person: 1, number: "plur", stem: "fang", ending: "en", position: "second", particle: 3 },
    ]);
  });
});
