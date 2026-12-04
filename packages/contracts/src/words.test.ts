import { describe, expect, it } from "vitest";
import {
  DictionaryEntry,
  WordEtymology,
  WordRelations,
  getWordEtymologyRoute,
  getWordRelationsRoute,
  SavedWord,
  SetWordStatus,
  WordLookup,
  WordPack,
  getWordPackRoute,
  lookupWordRoute,
  saveWordRoute,
  setWordStatusRoute,
} from "./words.js";

const word = {
  lemma: "Hund",
  count: 3,
  pos: "noun",
  gender: "m",
  plural: "Hunde",
  flags: [],
  gloss: "собака",
  gloss_language: "uk",
  source: "dictionary",
  rank: 812,
  parts: [],
  status: "unknown",
    own_translation: null,
};

describe("word pack contract", () => {
  it("is GET /api/videos/:videoId/words", () => {
    expect([getWordPackRoute.method, getWordPackRoute.path]).toEqual(["GET", "/api/videos/:videoId/words"]);
    expect(getWordPackRoute.params!.safeParse({ videoId: "x" }).success).toBe(false);
  });

  it("accepts dictionary, AI-made and unknown words", () => {
    const pack = {
      video_id: "0190f3c2-7d1a-7c00-8a00-000000000001",
      language: "de",
      native_language: "uk",
      words: [
        word,
        { ...word, lemma: "Schulterblick", source: "ai", rank: null, parts: ["Schulter", "Blick"] },
        { ...word, lemma: "xyz", pos: null, gender: null, plural: null, gloss: null, gloss_language: null, source: null, rank: null },
      ],
    };
    expect(WordPack.parse(pack)).toEqual(pack);
    expect(WordPack.safeParse({ ...pack, words: [{ ...word, source: "guess" }] }).success).toBe(false);
    expect(WordPack.safeParse({ ...pack, words: [{ ...word, count: 0 }] }).success).toBe(false);
  });
});

describe("word lookup contract", () => {
  const lookup = {
    video_id: "0190f3c2-7d1a-7c00-8a00-000000000001",
    line_index: 4,
    line: { text: "Der Hund läuft.", translation: "Собака біжить." },
    word: { i: 1, text: "Hund", pos: "NOUN", morph: "Case=Nom|Gender=Masc|Number=Sing" },
    language: "de",
    native_language: "uk",
    lemma: "Hund",
    status: "learning",
    rank: 812,
    gloss: "собака",
    gloss_language: "uk",
    entries: [
      {
        word: "Hund",
        pos: "noun",
        gender: "m",
        plural: "Hunde",
        flags: [],
        senses: [{ gloss: "dog", glosses: ["dog"], tags: [], example: "Der Hund bellt.", example_en: "The dog barks." }],
        ipa: ["/hʊnt/"],
        syllables: ["Hund"],
      },
    ],
    forms: [
      { form: "Hunde", pos: "noun", tags: ["nominative", "plural"] },
      { form: "Hundes", pos: "noun", tags: ["genitive", "singular"] },
    ],
    split: null,
    ai: null,
    connections: 2,
    saved_here: false,
    personal: null,
  };

  it("is GET by video, line index and word position", () => {
    expect([lookupWordRoute.method, lookupWordRoute.path]).toEqual(["GET", "/api/videos/:videoId/lines/:index/words/:i"]);
    expect(lookupWordRoute.params!.parse({ videoId: lookup.video_id, index: "4", i: "1" })).toEqual({
      videoId: lookup.video_id,
      index: 4,
      i: 1,
    });
    expect(lookupWordRoute.params!.safeParse({ videoId: lookup.video_id, index: "-1", i: "0" }).success).toBe(false);
  });

  it("accepts a dictionary word and a word without a lemma", () => {
    expect(WordLookup.parse(lookup)).toEqual(lookup);
    const punctuation = { ...lookup, lemma: null, status: "unknown", rank: null, gloss: null, gloss_language: null, entries: [], forms: [] };
    expect(WordLookup.parse(punctuation)).toEqual(punctuation);
  });

  it("sets a status with PUT /api/vocabulary/status", () => {
    expect([setWordStatusRoute.method, setWordStatusRoute.path]).toEqual(["PUT", "/api/vocabulary/status"]);
    expect(SetWordStatus.parse({ language: "de", lemma: " Hund ", status: "known" })).toEqual({
      language: "de",
      lemma: "Hund",
      status: "known",
    });
    expect(SetWordStatus.safeParse({ language: "de", lemma: "", status: "known" }).success).toBe(false);
    expect(SetWordStatus.safeParse({ language: "de", lemma: "Hund", status: "mastered" }).success).toBe(false);
  });
});

describe("save word contract", () => {
  it("is POST on the word's position and answers the saved word", () => {
    expect([saveWordRoute.method, saveWordRoute.path]).toEqual(["POST", "/api/videos/:videoId/lines/:index/words/:i/save"]);
    const saved = { language: "de", lemma: "Hund", status: "learning", connections: 1, already_saved: false };
    expect(SavedWord.parse(saved)).toEqual(saved);
    expect(SavedWord.safeParse({ ...saved, connections: 0 }).success).toBe(false);
  });
});

describe("sense contracts", () => {
  it("gets and sets the sense of a word at its position", async () => {
    const { getWordSenseRoute, setWordSenseRoute, WordSense, SetWordSense } = await import("./words.js");
    expect(getWordSenseRoute.path).toBe("/api/videos/:videoId/lines/:index/words/:i/sense");
    expect([setWordSenseRoute.method, setWordSenseRoute.path]).toEqual(["PUT", getWordSenseRoute.path]);
    const sense = { pick: { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "але", source: "ai" }, reason: null };
    expect(WordSense.parse(sense)).toEqual(sense);
    expect(WordSense.parse({ pick: null, reason: "limit" })).toEqual({ pick: null, reason: "limit" });
    expect(SetWordSense.safeParse({ entry_word: "aber", entry_pos: "conj", sense_index: -1 }).success).toBe(false);
  });
});

describe("dictionary extras contracts", () => {
  it("defines the related and etymology routes per language and lemma", () => {
    expect(getWordRelationsRoute.path).toBe("/api/dictionary/:language/:lemma/related");
    expect(getWordEtymologyRoute.path).toBe("/api/dictionary/:language/:lemma/etymology");
    expect(getWordRelationsRoute.params!.safeParse({ language: "de", lemma: "Hund" }).success).toBe(true);
    expect(getWordRelationsRoute.params!.safeParse({ language: "de", lemma: " " }).success).toBe(false);
    expect(getWordEtymologyRoute.params!.safeParse({ language: "d", lemma: "Hund" }).success).toBe(false);
  });

  it("defaults IPA and syllables to empty and parses relations", () => {
    const entry = DictionaryEntry.parse({ word: "Hund", pos: "noun", gender: "m", plural: "Hunde", flags: [], senses: [] });
    expect(entry).toMatchObject({ ipa: [], syllables: [] });
    expect(
      WordRelations.parse({
        entries: [
          {
            word: "Hund",
            pos: "noun",
            phrases: [{ word: "auf den Hund kommen", tags: [], note: null, gloss: "to go to the dogs", gloss_source: "ai", rank: null }],
            related: [],
            synonyms: [{ word: "Köter", tags: ["derogatory"], note: null, gloss: "mutt", gloss_source: "dictionary", rank: 9000 }],
            antonyms: [],
          },
        ],
      }).entries[0]!.phrases,
    ).toHaveLength(1);
    expect(WordEtymology.parse({ entries: [{ word: "Hund", pos: "noun", gloss: null, source: "wiktionary", parts: [{ word: "an-", kind: "prefix", pos: null, gloss: null }] }] }).entries).toHaveLength(1);
  });
});
