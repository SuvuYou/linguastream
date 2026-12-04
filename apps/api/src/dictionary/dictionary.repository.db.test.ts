import { db } from "@linguastream/db";
import { DictionaryRepository } from "./dictionary.repository";

const repo = new DictionaryRepository();

async function entry(
  word: string,
  pos: string,
  senses: object[],
  extra: { gender?: string; flags?: string[]; ipa?: string[]; syllables?: string[]; construction?: object; relations?: object } = {},
) {
  await db.dictionaryEntry.create({
    data: { language: "de", word, wordLower: word.toLowerCase(), pos, senses, senseCount: senses.length, ...extra },
  });
}

describe("DictionaryRepository (Postgres)", () => {
  it("serves IPA and syllables with the entries, and relations per lemma", async () => {
    const relations = {
      phrases: [{ word: "auf den Hund kommen", tags: [], note: null }],
      related: [{ word: "Hundeblick", tags: [], note: null }],
      synonyms: [{ word: "Köter", tags: ["derogatory"], note: null }],
      antonyms: [],
    };
    await entry("Hund", "noun", [{ gloss: "dog" }, { gloss: "scoundrel" }], {
      ipa: ["/hʊnt/"],
      syllables: ["Hund"],
      relations,
    });
    await entry("hund", "verb", [{ gloss: "to hound" }]);

    expect((await repo.fullEntries("de", "Hund")).map((e) => [e.word, e.ipa, e.syllables])).toEqual([
      ["Hund", ["/hʊnt/"], ["Hund"]],
      ["hund", [], []],
    ]);
    expect(await repo.relations("de", "hund")).toEqual([
      { word: "Hund", pos: "noun", ...relations },
      { word: "hund", pos: "verb", phrases: [], related: [], synonyms: [], antonyms: [] },
    ]);
    expect(await repo.relations("de", "Katze")).toEqual([]);
  });

  it("serves word construction with part meanings: cached native first, then the template's, then the dictionary's", async () => {
    const parts = [
      { word: "an-", kind: "prefix", gloss: null },
      { word: "fangen", kind: "word", gloss: "to catch (template)" },
    ];
    await entry("anfangen", "verb", [{ gloss: "to begin, to start" }], { construction: { source: "wiktionary", parts } });
    await entry("anfangen", "noun", [{ gloss: "beginnings" }], { construction: { source: "wiktionary", parts } });
    await entry("an-", "prefix", [{ gloss: "on, at; (rare) by" }]);
    await entry("an", "prep", [{ gloss: "at, on" }, { gloss: "to" }]);
    await entry("fangen", "verb", [{ gloss: "to catch" }]);
    await entry("Kindergarten", "noun", [{ gloss: "kindergarten" }], {
      construction: {
        source: "wiktionary",
        parts: [
          { word: "Kind", kind: "word", gloss: null },
          { word: "-er-", kind: "interfix", gloss: null },
          { word: "Garten", kind: "word", gloss: "garden" },
        ],
      },
    });
    await entry("kind", "adj", [{ gloss: "dated" }]);
    await entry("Kind", "noun", [{ gloss: "child" }, { gloss: "kid" }]);
    await entry("Haus", "noun", [{ gloss: "house" }]);
    await repo.saveGlossTranslations("de", "uk", [
      { word: "anfangen", pos: "verb", gloss: "to begin, to start", text: "починати" },
      { word: "an-", pos: "prefix", gloss: "on, at", text: "на-" },
    ]);

    expect(await repo.etymology("de", "anfangen", "uk")).toEqual([
      {
        word: "anfangen",
        pos: "verb",
        gloss: "починати",
        source: "wiktionary",
        parts: [
          { word: "an-", kind: "prefix", pos: "prefix", gloss: "на-" },
          { word: "fangen", kind: "word", pos: "verb", gloss: "to catch (template)" },
        ],
      },
    ]);
    expect((await repo.etymology("de", "anfangen", "en"))[0]!.gloss).toBe("to begin, to start");
    expect((await repo.etymology("de", "Kindergarten", "en"))[0]!.parts).toEqual([
      { word: "Kind", kind: "word", pos: "noun", gloss: "child" },
      { word: "-er-", kind: "interfix", pos: null, gloss: null },
      { word: "Garten", kind: "word", pos: null, gloss: "garden" },
    ]);
    expect(await repo.etymology("de", "Haus", "uk")).toEqual([]);
    expect(await repo.etymology("de", "Katze", "uk")).toEqual([]);
  });

  it("finds thesaurus synonyms across the lemma's synonym sets, without the lemma", async () => {
    await db.thesaurusTerm.createMany({
      data: [
        { language: "de", synset: 1, word: "anfangen", wordLower: "anfangen" },
        { language: "de", synset: 1, word: "beginnen", wordLower: "beginnen" },
        { language: "de", synset: 1, word: "loslegen", wordLower: "loslegen", tags: ["colloquial"] },
        { language: "de", synset: 2, word: "Anfangen", wordLower: "anfangen" },
        { language: "de", synset: 2, word: "Start", wordLower: "start" },
        { language: "de", synset: 3, word: "Hund", wordLower: "hund" },
        { language: "fr", synset: 1, word: "commencer", wordLower: "commencer" },
      ],
    });
    expect(await repo.thesaurusSynonyms("de", "anfangen")).toEqual([
      { word: "beginnen", tags: [], note: null },
      { word: "loslegen", tags: ["colloquial"], note: null },
      { word: "Start", tags: [], note: null },
    ]);
    expect(await repo.thesaurusSynonyms("de", "Katze")).toEqual([]);
  });

  it("knows whether a language is imported", async () => {
    expect(await new DictionaryRepository().isImported("de")).toBe(false);
    await entry("Hund", "noun", [{ gloss: "dog" }]);
    expect(await repo.isImported("de")).toBe(true);
    expect(await repo.isImported("fr")).toBe(false);
  });

  it("finds verb forms case-insensitively", async () => {
    await db.dictionaryForm.createMany({
      data: [
        { language: "de", form: "geht", formLower: "geht", lemma: "gehen", pos: "verb" },
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hund", pos: "noun" },
      ],
    });
    expect(await repo.canBeVerb("de", "Geht")).toBe(true);
    expect(await repo.canBeVerb("de", "Hunde")).toBe(false);
  });

  it("tells for each noun form whether it has an entry and which other lemmas with an entry list it", async () => {
    for (const word of ["Beste", "Gute", "Tag", "Tage", "Hund", "Weise", "Weiser"]) await entry(word, "noun", [{ gloss: word }]);
    await db.dictionaryForm.createMany({
      data: [
        { language: "de", form: "Beste", formLower: "beste", lemma: "Beste", pos: "noun" },
        { language: "de", form: "Tage", formLower: "tage", lemma: "Tage", pos: "noun" },
        { language: "de", form: "Tage", formLower: "tage", lemma: "Tag", pos: "noun" },
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hund", pos: "noun" },
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hunde", pos: "noun" },
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hund", pos: "noun" },
        { language: "de", form: "Weisen", formLower: "weisen", lemma: "Weise", pos: "noun" },
        { language: "de", form: "Weisen", formLower: "weisen", lemma: "Weiser", pos: "noun" },
        { language: "de", form: "geht", formLower: "geht", lemma: "gehen", pos: "verb" },
      ],
    });
    const found = await repo.nounForms("de", ["Beste", "Tage", "Hunde", "Weisen", "geht", "beste"]);
    expect(Object.fromEntries(found)).toEqual({
      Beste: { entry: true, lemmas: [] },
      Tage: { entry: true, lemmas: ["Tag"] },
      Hunde: { entry: false, lemmas: ["Hund"] },
      Weisen: { entry: false, lemmas: ["Weise", "Weiser"] },
    });
    expect((await repo.nounForms("de", [])).size).toBe(0);
  });

  it("finds entries of any part of speech by exact spelling", async () => {
    await entry("danke", "intj", [{ gloss: "thanks" }]);
    await entry("Muss", "noun", [{ gloss: "necessity" }]);
    expect(await repo.entryWords("de", ["danke", "muss", "Muss", "mussen"])).toEqual(new Set(["danke", "Muss"]));
    expect((await repo.entryWords("de", [])).size).toBe(0);
  });

  it("finds headwords of some parts of speech, case-insensitively", async () => {
    await entry("müssen", "verb", [{ gloss: "must" }]);
    await entry("Essen", "noun", [{ gloss: "food" }]);
    await entry("essen", "verb", [{ gloss: "to eat" }]);
    await entry("voll", "adj", [{ gloss: "full" }]);
    await entry("später", "adv", [{ gloss: "later" }]);
    expect(await repo.headwords("de", ["verb"], ["Müssen", "essen", "voll", "mussen"])).toEqual(new Set(["müssen", "essen"]));
    expect(await repo.headwords("de", ["adj", "adv"], ["voll", "später"])).toEqual(new Set(["voll", "später"]));
    expect((await repo.headwords("de", ["verb"], [])).size).toBe(0);
  });

  it("maps forms to their lemma only when exactly one lemma with an entry has them", async () => {
    for (const [word, pos] of [["müssen", "verb"], ["anfühlen", "verb"], ["wissen", "verb"], ["weißen", "verb"], ["gut", "adj"], ["spät", "adj"], ["später", "adv"]] as const)
      await entry(word, pos, [{ gloss: word }]);
    await db.dictionaryForm.createMany({
      data: [
        { language: "de", form: "muss", formLower: "muss", lemma: "müssen", pos: "verb" },
        { language: "de", form: "muss", formLower: "muss", lemma: "muss", pos: "verb" },
        { language: "de", form: "angefühlt", formLower: "angefühlt", lemma: "anfühlen", pos: "verb" },
        { language: "de", form: "angefühlt", formLower: "angefühlt", lemma: "anfühlen", pos: "verb" },
        { language: "de", form: "Muss", formLower: "muss", lemma: "Muss", pos: "noun" },
        { language: "de", form: "weiß", formLower: "weiß", lemma: "wissen", pos: "verb" },
        { language: "de", form: "weiß", formLower: "weiß", lemma: "weißen", pos: "verb" },
        { language: "de", form: "besser", formLower: "besser", lemma: "gut", pos: "adj" },
        { language: "de", form: "später", formLower: "später", lemma: "spät", pos: "adj" },
        { language: "de", form: "später", formLower: "später", lemma: "später", pos: "adv" },
      ],
    });
    const found = await repo.formLemmas("de", ["verb"], ["Muss", "angefühlt", "weiß", "besser"]);
    expect(Object.fromEntries(found)).toEqual({ muss: "müssen", angefühlt: "anfühlen" });
    expect(Object.fromEntries(await repo.formLemmas("de", ["adj"], ["besser", "später"]))).toEqual({ besser: "gut", später: "spät" });
    expect(Object.fromEntries(await repo.formLemmas("de", ["adj", "adv"], ["besser", "später"]))).toEqual({ besser: "gut" });
    expect((await repo.formLemmas("de", ["verb"], [])).size).toBe(0);
  });

  it("groups entries by lowercase word with their first sense", async () => {
    await entry("Essen", "noun", [{ gloss: "food", example: "Das Essen ist kalt." }, { gloss: "meal" }], { gender: "n" });
    await entry("essen", "verb", [{ gloss: "to eat" }], { flags: ["strong"] });
    await entry("Hund", "noun", []);
    const found = await repo.entries("de", ["Essen", "essen", "Hund", "Katze"]);
    expect([...found.keys()].sort()).toEqual(["essen", "hund"]);
    expect(found.get("essen")?.sort((a, b) => a.pos.localeCompare(b.pos))).toEqual([
      { word: "Essen", pos: "noun", gender: "n", plural: null, flags: [], senseCount: 2, firstGloss: "food", firstExample: "Das Essen ist kalt." },
      { word: "essen", pos: "verb", gender: null, plural: null, flags: ["strong"], senseCount: 1, firstGloss: "to eat", firstExample: null },
    ]);
    expect(found.get("hund")?.[0]).toMatchObject({ firstGloss: null, firstExample: null });
  });

  it("returns ranks by exact lemma", async () => {
    await db.lemmaFrequency.createMany({
      data: [
        { language: "de", word: "Hund", count: 100n, rank: 812 },
        { language: "de", word: "hund", count: 1n, rank: 40000 },
      ],
    });
    expect(await repo.ranks("de", ["Hund", "Katze"])).toEqual(new Map([["Hund", 812]]));
  });

  it("saves and reads gloss translations per target language, keeping the first", async () => {
    const dog = { word: "Hund", pos: "noun", gloss: "dog" };
    await repo.saveGlossTranslations("de", "uk", [{ ...dog, text: "собака" }]);
    await repo.saveGlossTranslations("de", "uk", [{ ...dog, text: "пес" }]);
    await repo.saveGlossTranslations("de", "pl", [{ ...dog, text: "pies" }]);
    const found = await repo.glossTranslations("de", "uk", [dog, { word: "Katze", pos: "noun", gloss: "cat" }]);
    expect([...found.values()]).toEqual(["собака"]);
    expect(await repo.glossTranslations("de", "uk", [])).toEqual(new Map());
  });

  it("saves and reads AI word entries", async () => {
    const word = { lemma: "Schulterblick", pos: "noun", gender: "m", gloss: "погляд через плече", parts: ["Schulter", "Blick"] };
    await repo.saveAiWords("de", "uk", [word]);
    await repo.saveAiWords("de", "uk", []);
    expect(await repo.aiWords("de", "uk", ["Schulterblick", "Trevor"])).toEqual(
      new Map([["Schulterblick", { pos: "noun", gender: "m", gloss: "погляд через плече", parts: ["Schulter", "Blick"] }]]),
    );
    expect(await repo.aiWords("de", "en", ["Schulterblick"])).toEqual(new Map());
  });

  it("returns every entry for a lemma with all senses, most senses first", async () => {
    await entry("essen", "verb", [{ gloss: "to eat", glosses: ["to eat"], tags: ["transitive"], example: "Wir essen.", example_en: "We eat." }]);
    await entry("Essen", "noun", [{ gloss: "food" }, { gloss: "meal" }], { gender: "n" });
    await entry("Esse", "noun", [{ gloss: "chimney" }]);
    expect(await repo.fullEntries("de", "Essen")).toEqual([
      {
        word: "Essen",
        pos: "noun",
        gender: "n",
        plural: null,
        flags: [],
        senses: [
          { gloss: "food", glosses: ["food"], tags: [], example: null, example_en: null },
          { gloss: "meal", glosses: ["meal"], tags: [], example: null, example_en: null },
        ],
        ipa: [],
        syllables: [],
      },
      {
        word: "essen",
        pos: "verb",
        gender: null,
        plural: null,
        flags: [],
        senses: [{ gloss: "to eat", glosses: ["to eat"], tags: ["transitive"], example: "Wir essen.", example_en: "We eat." }],
        ipa: [],
        syllables: [],
      },
    ]);
    expect(await repo.fullEntries("de", "Katze")).toEqual([]);
  });

  it("lists a lemma's forms with their tags, once each", async () => {
    await db.dictionaryForm.createMany({
      data: [
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hund", pos: "noun", tags: ["nominative", "plural"] },
        { language: "de", form: "Hunde", formLower: "hunde", lemma: "Hund", pos: "noun", tags: ["nominative", "plural"] },
        { language: "de", form: "Hundes", formLower: "hundes", lemma: "Hund", pos: "noun", tags: ["genitive", "singular"] },
        { language: "de", form: "hunde", formLower: "hunde", lemma: "hunden", pos: "verb", tags: [] },
      ],
    });
    expect(await repo.forms("de", "Hund")).toEqual([
      { form: "Hunde", pos: "noun", tags: ["nominative", "plural"] },
      { form: "Hundes", pos: "noun", tags: ["genitive", "singular"] },
    ]);
    expect(await repo.forms("de", "Katze")).toEqual([]);
  });
  it("caches a usage note per sense and target language, a null note too, and keeps the first answer", async () => {
    const key = { word: "Bock", pos: "noun", gloss: "billy goat" };
    expect(await repo.usageNote("de", "uk", key)).toBeNull();
    await repo.saveUsageNote("de", "uk", key, "Нейтральне слово.");
    await repo.saveUsageNote("de", "uk", key, "Друга відповідь.");
    await repo.saveUsageNote("de", "en", key, null);
    expect(await repo.usageNote("de", "uk", key)).toEqual({ note: "Нейтральне слово." });
    expect(await repo.usageNote("de", "en", key)).toEqual({ note: null });
    expect(await repo.usageNote("de", "uk", { ...key, gloss: "desire" })).toBeNull();
  });
});
