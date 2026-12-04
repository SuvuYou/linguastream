import { describe, expect, it } from "vitest";
import { RELATIONS_LIMIT, parseFrequencyLine, parseLine } from "../src/dictionary/wiktextract.js";
import { kaikki } from "./helpers/kaikki.js";

const parse = (entry: object) => parseLine(JSON.stringify(entry));

describe("parseLine", () => {
  it("reads a noun with gender, plural, senses with examples, and its forms", () => {
    const { entry, forms } = parse(kaikki.hund);
    expect(entry).toEqual({
      word: "Hund",
      pos: "noun",
      gender: "m",
      plural: "Hunde",
      flags: [],
      senses: [
        {
          gloss: "dog (Canis lupus familiaris)",
          glosses: ["dog (Canis lupus familiaris)"],
          tags: [],
          example: "Der Hund bellt.",
          example_en: "The dog barks.",
        },
        { gloss: "scoundrel", glosses: ["scoundrel"], tags: ["derogatory"], example: null, example_en: null },
      ],
      ipa: [],
      syllables: [],
      construction: null,
      relations: { phrases: [], related: [], synonyms: [], antonyms: [] },
    });
    expect(forms.map((f) => f.form)).toEqual(["Hund", "Hunde", "Hundes"]);
    expect(forms.every((f) => f.lemma === "Hund" && f.pos === "noun")).toBe(true);
  });

  it("keeps only the form link of a 'form of' entry", () => {
    expect(parse(kaikki.hunde)).toEqual({
      entry: null,
      forms: [
        { form: "Hunde", lemma: "Hunde", pos: "noun", tags: [] },
        { form: "Hunde", lemma: "Hund", pos: "noun", tags: ["form-of"] },
      ],
    });
  });

  it("finds separable verbs from split forms and never indexes the auxiliary as a form", () => {
    const { entry, forms } = parse(kaikki.anfangen);
    expect(entry!.flags).toEqual(["reflexive", "separable"]);
    expect(entry!.senses[0]!.example_en).toBe("We start.");
    expect(forms.map((f) => f.form)).toEqual(["anfangen", "fängt an", "angefangen"]);
  });

  it("reads verb flags from categories, raw glosses, and no gender for non-nouns", () => {
    const { entry } = parse(kaikki.gehen);
    expect(entry).toMatchObject({ gender: null, plural: null, flags: ["aux-sein"] });
    expect(entry!.senses[0]!.gloss).toBe("(intransitive) to go");
  });

  it("finds the gender in tags, and skips other languages and broken lines", () => {
    expect(parse({ ...kaikki.hund, head_templates: [], tags: ["feminine"] }).entry!.gender).toBe("f");
    expect(parse(kaikki.english)).toEqual({ entry: null, forms: [] });
    expect(parseLine("not json")).toEqual({ entry: null, forms: [] });
    expect(parse({ lang_code: "de", pos: "noun" })).toEqual({ entry: null, forms: [] });
  });
});

describe("parseFrequencyLine", () => {
  it("reads 'word count' and lowercases the word", () => {
    expect(parseFrequencyLine("Ich 1234\r")).toEqual({ word: "ich", count: 1234 });
    expect(parseFrequencyLine("broken")).toBeNull();
    expect(parseFrequencyLine("a b c")).toBeNull();
    expect(parseFrequencyLine("x -3")).toBeNull();
  });
});

describe("parseLine extras", () => {
  const hund = {
    ...kaikki.hund,
    sounds: [
      { ipa: "/hʊnt/" },
      { rhymes: "-ʊnt" },
      { audio: "De-Hund.ogg", ogg_url: "https://upload.wikimedia.org/x.ogg" },
      { ipa: "[hʊnt]" },
      { ipa: "/hʊnt/" },
    ],
    hyphenations: [{ parts: [] }, { parts: ["Hund"] }],
    related: [
      { word: "auf den Hund kommen", _dis1: "0 0" },
      { word: "Hundeblick" },
      { tags: ["masculine"], word: "Hundefreund" },
      { word: "Hund" },
      { word: "Hundeblick" },
    ],
    derived: [{ word: "Schäferhund" }, { word: "da liegt der Hund begraben" }],
    synonyms: [{ tags: ["childish"], word: "Wauwau" }, { word: "Köter" }],
    senses: [
      ...kaikki.hund.senses,
      { glosses: ["coward"], synonyms: [{ word: "Köter" }, { word: "Feigling", english: "coward" }], antonyms: [{ word: "Held" }] },
    ],
  };

  it("reads IPA without duplicates and the first syllable split", () => {
    const { entry } = parse(hund);
    expect(entry!.ipa).toEqual(["/hʊnt/", "[hʊnt]"]);
    expect(entry!.syllables).toEqual(["Hund"]);
    expect(parse({ ...kaikki.anfangen, hyphenations: [{ parts: ["an", "fan", "gen"] }] }).entry!.syllables).toEqual(["an", "fan", "gen"]);
  });

  it("splits phrases from related words and gathers synonyms and antonyms from the entry and its senses", () => {
    const { relations } = parse(hund).entry!;
    expect(relations.phrases.map((t) => t.word)).toEqual(["da liegt der Hund begraben", "auf den Hund kommen"]);
    expect(relations.related).toEqual([
      { word: "Schäferhund", tags: [], note: null },
      { word: "Hundeblick", tags: [], note: null },
      { word: "Hundefreund", tags: ["masculine"], note: null },
    ]);
    expect(relations.synonyms).toEqual([
      { word: "Wauwau", tags: ["childish"], note: null },
      { word: "Köter", tags: [], note: null },
      { word: "Feigling", tags: [], note: "coward" },
    ]);
    expect(relations.antonyms).toEqual([{ word: "Held", tags: [], note: null }]);
  });

  it("caps each list", () => {
    const many = Array.from({ length: RELATIONS_LIMIT + 50 }, (_, i) => ({ word: `Hund${i}` }));
    expect(parse({ ...kaikki.hund, related: many }).entry!.relations.related).toHaveLength(RELATIONS_LIMIT);
  });
});

describe("word construction", () => {
  const withTemplates = (word: string, templates: { name: string; args: Record<string, string> }[], extra = {}) =>
    parse({ ...kaikki.hund, word, etymology_templates: templates, ...extra }).entry!.construction;

  it("reads a compound with the template's glosses, skipping other templates", () => {
    expect(
      withTemplates("Hundeblick", [
        { name: "inh", args: { "1": "de", "2": "gmh", "3": "x" } },
        { name: "compound", args: { "1": "de", "2": "Hund", t1: "dog", "3": "Blick", t2: "look, glance" } },
      ]),
    ).toEqual({
      source: "wiktionary",
      parts: [
        { word: "Hund", kind: "word", gloss: "dog" },
        { word: "Blick", kind: "word", gloss: "look, glance" },
      ],
    });
  });

  it("adds the hyphens prefix and suffix templates leave out, and reads glossN and interfixes", () => {
    expect(withTemplates("aufstehen", [{ name: "prefix", args: { "1": "de", "2": "auf", "3": "stehen" } }])!.parts).toEqual([
      { word: "auf-", kind: "prefix", gloss: null },
      { word: "stehen", kind: "word", gloss: null },
    ]);
    expect(
      withTemplates("Freundschaft", [{ name: "suffix", args: { "1": "de", "2": "Freund", gloss1: "friend", "3": "schaft", gloss2: "-ship" } }])!.parts,
    ).toEqual([
      { word: "Freund", kind: "word", gloss: "friend" },
      { word: "-schaft", kind: "suffix", gloss: "-ship" },
    ]);
    expect(
      withTemplates("Kindergarten", [{ name: "affix", args: { "1": "de", "2": "Kind", "3": "-er-", "4": "Garten", t1: "child", t3: "garden" } }])!
        .parts.map((p) => [p.word, p.kind, p.gloss]),
    ).toEqual([
      ["Kind", "word", "child"],
      ["-er-", "interfix", null],
      ["Garten", "word", "garden"],
    ]);
  });

  it("reads inline glosses and drops other modifiers", () => {
    expect(withTemplates("Eurovision", [{ name: "af", args: { "1": "de", "2": "euro-<t:Euro->", "3": "Vision<pos:noun>" } }])!.parts).toEqual([
      { word: "euro-", kind: "prefix", gloss: "Euro-" },
      { word: "Vision", kind: "word", gloss: null },
    ]);
  });

  it("skips templates in other languages or scripts", () => {
    expect(withTemplates("pseudonym", [{ name: "af", args: { "1": "de", "2": "ψευδής<t:false>", "3": "-ος" } }])).toBeNull();
    expect(withTemplates("x", [{ name: "af", args: { "1": "de", "2": "la:pseudo-", "3": "nym" } }])).toBeNull();
    expect(withTemplates("x", [{ name: "af", args: { "1": "en", "2": "a-", "3": "b" } }])).toBeNull();
    expect(withTemplates("x", [{ name: "compound", args: { "1": "de", "2": "Hund" } }])).toBeNull();
  });

  it("falls back to the separable split, or has none", () => {
    expect(parse({ ...kaikki.anfangen, etymology_templates: [] }).entry!.construction).toEqual({
      source: "split",
      parts: [
        { word: "an-", kind: "prefix", gloss: null },
        { word: "fangen", kind: "word", gloss: null },
      ],
    });
    expect(parse(kaikki.hund).entry!.construction).toBeNull();
  });
});
