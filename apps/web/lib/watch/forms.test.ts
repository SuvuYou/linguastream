import type { DictionaryEntry, WordForm } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { formsView, type FormsView } from "./forms";

const f = (pos: string) => (form: string, tags: string) => ({ form, pos, tags: tags ? tags.split(" ") : [] });
const verb = f("verb");
const noun = f("noun");
const adj = f("adj");

const entry = (pos: string, extra: Partial<DictionaryEntry> = {}): DictionaryEntry => ({
  word: "x",
  pos,
  gender: null,
  plural: null,
  flags: [],
  senses: [],
  ipa: [],
  syllables: [],
  ...extra,
});

const ANFANGEN: WordForm[] = [
  verb("fängt an", "present singular third-person"),
  verb("fing an", "past"),
  verb("angefangen", "participle past"),
  verb("de-conj", "inflection-template"),
  verb("anfangen", "infinitive"),
  verb("anfangend", "participle present"),
  verb("angefangen", "participle past"),
  verb("anzufangen", "infinitive infinitive-zu"),
  verb("fange an", "first-person indicative present singular"),
  verb("fangen an", "first-person indicative plural present"),
  verb("fange an", "first-person singular subjunctive subjunctive-i"),
  verb("fängst an", "indicative present second-person singular"),
  verb("fangt an", "indicative plural present second-person"),
  verb("fängt an", "indicative present singular third-person"),
  verb("fangen an", "indicative plural present third-person"),
  verb("fing an", "first-person indicative preterite singular"),
  verb("fingen an", "first-person indicative plural preterite"),
  verb("finge an", "first-person formal rare singular subjunctive subjunctive-ii"),
  verb("fingst an", "indicative preterite second-person singular"),
  verb("fingt an", "indicative plural preterite second-person"),
  verb("fing an", "indicative preterite singular third-person"),
  verb("fingen an", "indicative plural preterite third-person"),
  verb("fang an", "imperative second-person singular"),
  verb("fange an", "imperative second-person singular"),
  verb("fangt an", "imperative plural second-person"),
  verb("anfange", "first-person indicative present singular subordinate-clause"),
  verb("hat angefangen", "indicative multiword-construction perfect singular third-person"),
  verb("ist angefangen", "Northwest-German colloquial indicative multiword-construction perfect singular third-person"),
  verb("wird anfangen", "future future-i indicative multiword-construction singular third-person"),
];

const view = (forms: WordForm[], entries: DictionaryEntry[], text: string, morph: string | null, lemma = "x") =>
  formsView({ forms, entries, lemma, word: { text, morph } });

const marked = (v: FormsView | null) => {
  if (!v) return [];
  if (v.kind === "noun") return v.rows.flatMap((r) => [r.singular, r.plural].filter((c) => c.here).map((c) => [r.label, c.forms]));
  if (v.kind === "verb") return [...v.sections, ...v.more].flatMap((s) => s.rows.filter((r) => r.here).map((r) => [s.title, r.label]));
  if (v.kind === "adjective") return v.key.filter((c) => c.here).map((c) => c.label);
  return v.rows.filter((r) => r.here).map((r) => r.label);
};

describe("formsView: verbs", () => {
  const v = view(ANFANGEN, [entry("verb", { flags: ["separable"] })], "fangen", "Mood=Ind|Number=Plur|Person=1|Tense=Pres|VerbForm=Fin");

  it("leads with key forms, the perfect from the dictionary's standard form", () => {
    expect(v?.kind === "verb" && v.key.map((c) => [c.label, c.forms])).toEqual([
      ["3rd person present", ["fängt an"]],
      ["Past", ["fing an"]],
      ["Perfect", ["hat angefangen"]],
    ]);
  });

  it("builds present, past and imperative tables without repeats, variants or subordinate forms", () => {
    if (v?.kind !== "verb") throw new Error("verb view expected");
    const rows = (title: string) => v.sections.find((s) => s.title === title)!.rows.map((r) => [r.label, r.forms.join(" / ")]);
    expect(v.sections.map((s) => s.title)).toEqual(["Present", "Past", "Imperative"]);
    expect(rows("Present")).toEqual([
      ["ich", "fange an"],
      ["du", "fängst an"],
      ["er / sie / es", "fängt an"],
      ["wir", "fangen an"],
      ["ihr", "fangt an"],
      ["sie / Sie", "fangen an"],
    ]);
    expect(rows("Past")[2]).toEqual(["er / sie / es", "fing an"]);
    expect(rows("Imperative")).toEqual([
      ["du", "fang an! / fange an!"],
      ["ihr", "fangt an!"],
      ["Sie", "fangen Sie an!"],
    ]);
  });

  it("folds subjunctives, participles and the zu-infinitive under more forms", () => {
    if (v?.kind !== "verb") throw new Error("verb view expected");
    expect(v.more.map((s) => s.title)).toEqual(["Subjunctive I", "Subjunctive II", "Infinitive and participles"]);
    expect(v.more[2]!.rows.map((r) => [r.label, r.forms])).toEqual([
      ["infinitive", ["anfangen"]],
      ["zu-infinitive", ["anzufangen"]],
      ["present participle", ["anfangend"]],
      ["past participle", ["angefangen"]],
    ]);
  });

  it("marks the cell from the word's analysis", () => {
    expect(marked(v)).toEqual([["Present", "wir"]]);
    expect(marked(view(ANFANGEN, [entry("verb")], "fing", "Mood=Ind|Number=Sing|Person=3|Tense=Past|VerbForm=Fin"))).toEqual([
      ["Past", "er / sie / es"],
    ]);
    expect(marked(view(ANFANGEN, [entry("verb")], "finge", "Mood=Sub|Number=Sing|Person=1|Tense=Past"))).toEqual([
      ["Subjunctive II", "ich"],
    ]);
    expect(marked(view(ANFANGEN, [entry("verb")], "angefangen", "VerbForm=Part"))).toEqual([
      ["Infinitive and participles", "past participle"],
    ]);
  });

  it("falls back to the clicked text, or marks nothing", () => {
    expect(marked(view(ANFANGEN, [entry("verb")], "fängst", null))).toEqual([["Present", "du"]]);
    expect(marked(view(ANFANGEN, [entry("verb")], "Hafen", null))).toEqual([]);
  });

  it("builds the perfect with sein from the flag when the dictionary has no perfect forms", () => {
    const gehen = [
      verb("geht", "indicative present singular third-person"),
      verb("ging", "indicative preterite singular third-person"),
      verb("gegangen", "participle past"),
    ];
    const v2 = view(gehen, [entry("verb", { flags: ["aux-sein"] })], "geht", null);
    expect(v2?.kind === "verb" && v2.key.map((c) => c.forms[0])).toEqual(["geht", "ging", "ist gegangen"]);
    expect(v2?.kind === "verb" && v2.sections.map((s) => s.title)).toEqual(["Present", "Past"]);
  });
});

const HUND: WordForm[] = [
  noun("Hundes", "genitive"),
  noun("Hunde", "plural"),
  noun("Hündchen", "diminutive neuter"),
  noun("Hündlein", "diminutive neuter"),
  noun("Hund", "nominative singular"),
  noun("Hunde", "definite nominative plural"),
  noun("Hünde", "definite nominative nonstandard plural"),
  noun("Hundes", "genitive singular"),
  noun("Hunds", "genitive singular"),
  noun("Hunde", "definite genitive plural"),
  noun("Hund", "dative singular"),
  noun("Hunden", "dative definite plural"),
  noun("Hund", "accusative singular"),
  noun("Hunde", "accusative definite plural"),
  noun("Mägdchen", "alternative obsolete"),
];

describe("formsView: nouns", () => {
  it("builds a case × number table with articles from the gender and lists diminutives", () => {
    const v = view(HUND, [entry("noun", { gender: "m" })], "Hund", "Case=Dat|Gender=Masc|Number=Sing");
    if (v?.kind !== "noun") throw new Error("noun view expected");
    expect(v.rows.map((r) => [r.label, r.singular.article, r.singular.forms.join(" / "), r.plural.article, r.plural.forms.join(" / ")])).toEqual([
      ["Nominative", "der", "Hund", "die", "Hunde"],
      ["Genitive", "des", "Hundes / Hunds", "der", "Hunde"],
      ["Dative", "dem", "Hund", "den", "Hunden"],
      ["Accusative", "den", "Hund", "die", "Hunde"],
    ]);
    expect(v.diminutives).toEqual(["Hündchen", "Hündlein"]);
    expect(marked(v)).toEqual([["Dative", ["Hund"]]]);
  });

  it("leaves out articles when the gender is missing or mixed, and falls back to the text", () => {
    const v = view(HUND, [entry("noun", { gender: "m,n" })], "Hunden", null);
    if (v?.kind !== "noun") throw new Error("noun view expected");
    expect(v.rows.every((r) => r.singular.article === null && r.plural.article === null)).toBe(true);
    expect(marked(v)).toEqual([["Dative", ["Hunden"]]]);
  });
});

const SCHNELL: WordForm[] = [
  adj("schneller", "masculine nominative singular strong"),
  adj("schneller", "comparative"),
  adj("am schnellsten", "superlative"),
  adj("schnell", "masculine predicative singular"),
  adj("schneller", "masculine nominative singular strong without-article"),
  adj("schnelle", "feminine nominative singular strong without-article"),
  adj("schnelles", "neuter nominative singular strong without-article"),
  adj("schnelle", "nominative plural strong without-article"),
  adj("schnellem", "dative masculine singular strong without-article"),
  adj("der schnelle", "definite includes-article masculine nominative singular weak"),
  adj("die schnellen", "definite includes-article nominative plural weak"),
  adj("ein schneller", "includes-article indefinite masculine mixed nominative singular"),
  adj("schnellen", "indefinite mixed nominative plural"),
  adj("keine schnellen", "includes-article indefinite mixed negative nominative plural"),
  adj("schnellerer", "comparative masculine nominative singular strong without-article"),
  adj("der schnellste", "definite includes-article masculine nominative singular superlative weak"),
];

describe("formsView: adjectives", () => {
  const v = view(SCHNELL, [entry("adj")], "schnell", "Degree=Pos", "schnell");

  it("shows comparison, forms before a noun and the declension tables", () => {
    if (v?.kind !== "adjective") throw new Error("adjective view expected");
    expect(v.key.map((c) => [c.label, c.forms])).toEqual([
      ["Positive", ["schnell"]],
      ["Comparative", ["schneller"]],
      ["Superlative", ["am schnellsten"]],
    ]);
    expect(v.beforeNoun.map((c) => [c.label, c.forms])).toEqual([
      ["definite", ["der schnelle"]],
      ["indefinite", ["ein schneller"]],
      ["no article", ["schneller"]],
    ]);
    expect(v.declension.strong[0]!.cells.map((c) => c.forms.join())).toEqual(["schneller", "schnelle", "schnelles", "schnelle"]);
    expect(v.declension.strong[2]!.cells[0]!.forms).toEqual(["schnellem"]);
    expect(v.declension.weak[0]!.cells.map((c) => c.forms.join())).toEqual(["der schnelle", "", "", "die schnellen"]);
    expect(v.declension.mixed[0]!.cells[3]!.forms).toEqual(["schnellen"]);
  });

  it("marks the key form by degree, or by text", () => {
    expect(marked(v)).toEqual(["Positive"]);
    expect(marked(view(SCHNELL, [entry("adj")], "schneller", "Degree=Cmp", "schnell"))).toEqual(["Comparative"]);
    expect(marked(view(SCHNELL, [entry("adj")], "schneller", null, "schnell"))).toEqual(["Comparative"]);
  });
});

describe("formsView: other words", () => {
  it("lists the remaining forms without repeats or variants", () => {
    const adv = f("adv");
    const v = view(
      [adv("gern", ""), adv("lieber", "comparative"), adv("lieber", "comparative"), adv("am liebsten", "superlative"), adv("gerne", "alternative")],
      [entry("adv")],
      "lieber",
      null,
    );
    expect(v).toEqual({
      kind: "list",
      rows: [
        { label: "comparative", forms: ["lieber"], here: true },
        { label: "superlative", forms: ["am liebsten"], here: false },
      ],
    });
  });

  it("returns nothing when no forms are left", () => {
    expect(view([verb("anfangen", "form-of")], [entry("verb")], "anfangen", null)).toBeNull();
    expect(view([], [], "x", null)).toBeNull();
  });
});
