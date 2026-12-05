import { describe, expect, it, vi } from "vitest";
import type { DictionaryEntry } from "@linguastream/contracts";
import type { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { glossKey, type DictionaryRepository } from "./dictionary.repository";
import type { LookupLine, WordLookupRepository } from "./word-lookup.repository";
import { buildPhraseIndex } from "@linguastream/db";
import type { PhrasesRepository } from "./phrases.repository";
import { WordLookupService } from "./word-lookup.service";

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";

const sense = (gloss: string) => ({ gloss, glosses: [gloss], tags: [], example: null, example_en: null });
const entry = (word: string, pos: string, glosses: string[]): DictionaryEntry => ({
  word,
  pos,
  gender: null,
  plural: null,
  flags: [],
  senses: glosses.map(sense),
  ipa: [],
  syllables: [],
});

const LINE: LookupLine = {
  lineId: "line-7",
  startMs: 7000,
  endMs: 9000,
  youtubeVideoId: "yt-1",
  videoTitle: "Ein Tag",
  language: "de",
  nativeLanguage: "uk",
  text: "Das Essen fängt an, sagt Anna.",
  translation: "Їжа починається, каже Анна.",
  words: [
    { i: 0, text: "Das", start_ms: 0, lemma: "der", pos: "DET" },
    { i: 1, text: "Essen", start_ms: 100, lemma: "Essen", pos: "NOUN", morph: "Case=Nom|Gender=Neut|Number=Sing" },
    { i: 2, text: "fängt", start_ms: 200, lemma: "anfangen", pos: "VERB", morph: "Number=Sing|Person=3|Tense=Pres" },
    { i: 3, text: "an,", start_ms: 300, lemma: "anfangen", pos: "ADP", particle_of: 2 },
    { i: 4, text: "sagt", start_ms: 400, lemma: "sagen", pos: "VERB" },
    { i: 5, text: "Anna.", start_ms: 500, lemma: "Anna", pos: "PROPN" },
  ],
  nearbyWords: [],
  nearbyLines: [],
};

function setup(line: LookupLine | null = LINE) {
  const lookups = {
    line: vi.fn(async () => line),
    linesWithLemma: vi.fn(async (_userId: string, videoId: string) =>
      videoId === VIDEO && line ? [{ index: 7, startMs: 9000, text: line.text, words: line.words }] : null,
    ),
  };
  const dictionary = {
    fullEntries: vi.fn(async (_language: string, lemma: string) =>
      lemma === "Essen" ? [entry("essen", "verb", ["to eat"]), entry("Essen", "noun", ["food; meal", "dinner"])] : [],
    ),
    forms: vi.fn(async (_language: string, lemma: string) =>
      lemma === "Essen" ? [{ form: "Essens", pos: "noun", tags: ["genitive", "singular"] }] : [],
    ),
    ranks: vi.fn(async () => new Map([["Essen", 1200]])),
    glossTranslations: vi.fn(async () => new Map([[glossKey({ word: "Essen", pos: "noun", gloss: "food" }), "їжа"]])),
    aiWords: vi.fn(async () => new Map([["anfangen", { pos: "verb", gender: null, gloss: "починати", parts: [] }]])),
  };
  const vocabulary = {
    status: vi.fn(async () => "learning" as const),
    savedInfo: vi.fn(async () => ({ connections: 2, savedHere: true })),
  };
  const phrases = {
    index: vi.fn(async () =>
      buildPhraseIndex([
        { text: "Anna Bescheid sagen", gloss: "never" },
        { text: "Essen sagen", gloss: "to say a meal; to announce dinner" },
      ]),
    ),
  };
  const service = new WordLookupService(
    lookups as unknown as WordLookupRepository,
    dictionary as unknown as DictionaryRepository,
    vocabulary as unknown as VocabularyRepository,
    phrases as unknown as PhrasesRepository,
  );
  return { service, lookups, dictionary, vocabulary, phrases };
}

const ask = (i: number, index = 7) => ({ userId: "u1", videoId: VIDEO, index, i });

describe("WordLookupService", () => {
  it("lists a lemma's counted uses, the verb of a separable verb once and not its particle", async () => {
    const { service, lookups } = setup();
    expect(await service.uses("u1", VIDEO, "anfangen")).toEqual({
      lemma: "anfangen",
      uses: [{ line_index: 7, i: 2, start_ms: 9000, text: LINE.text, marks: ["fängt", "an,"] }],
    });
    expect(lookups.linesWithLemma).toHaveBeenCalledWith("u1", VIDEO, "anfangen");
    expect((await service.uses("u1", VIDEO, "Anna"))!.uses).toEqual([]);
    expect(await service.uses("u1", "0190f3c2-7d1a-7c00-8a00-00000000dead", "Essen")).toBeNull();
  });

  it("returns the line, the word, its status, rank, native gloss and every entry, exact spelling first", async () => {
    const { service, lookups, dictionary, vocabulary } = setup();
    const result = await service.lookup(ask(1));
    expect(lookups.line).toHaveBeenCalledWith("u1", VIDEO, 7);
    expect(vocabulary.status).toHaveBeenCalledWith("u1", "de", "Essen");
    expect(result).toEqual({
      video_id: VIDEO,
      line_index: 7,
      line: { text: LINE.text, translation: LINE.translation },
      word: { i: 1, text: "Essen", pos: "NOUN", morph: "Case=Nom|Gender=Neut|Number=Sing" },
      language: "de",
      native_language: "uk",
      lemma: "Essen",
      status: "learning",
      rank: 1200,
      gloss: "їжа",
      gloss_language: "uk",
      entries: [entry("Essen", "noun", ["food; meal", "dinner"]), entry("essen", "verb", ["to eat"])],
      forms: [{ form: "Essens", pos: "noun", tags: ["genitive", "singular"] }],
      split: null,
      phrase: null,
      ai: null,
      connections: 2,
      saved_here: true,
    });
    expect(vocabulary.savedInfo).toHaveBeenCalledWith("u1", "de", "Essen", "line-7");
    expect(dictionary.aiWords).not.toHaveBeenCalled();
  });

  it("gives a verb's particle the verb's lemma and analysis, the split, and an AI entry when the dictionary has none", async () => {
    const { service, dictionary } = setup();
    const result = await service.lookup(ask(3));
    expect(result).toMatchObject({
      lemma: "anfangen",
      word: { i: 3, text: "an,", pos: "VERB", morph: "Number=Sing|Person=3|Tense=Pres" },
      split: { verb: "fängt", particle: "an", prefix: "an", base: "fangen" },
      entries: [],
      ai: { gloss: "починати" },
      gloss: "починати",
      gloss_language: "uk",
      rank: null,
    });
    expect(dictionary.glossTranslations).not.toHaveBeenCalled();
  });

  it("finds the split from the verb too, with the particle in the next line", async () => {
    const { service } = setup({
      ...LINE,
      words: LINE.words.slice(0, 3),
      nearbyWords: [{ i: 6, text: "an.", start_ms: 900, lemma: "anfangen", pos: "ADP", particle_of: 2 }],
      nearbyLines: [
        {
          index: 8,
          lineId: "line-8",
          startMs: 9000,
          endMs: 10000,
          text: "an.",
          translation: null,
          words: [{ i: 6, text: "an.", start_ms: 900, lemma: "anfangen", pos: "ADP", particle_of: 2 }],
        },
      ],
    });
    expect(await service.lookup(ask(2))).toMatchObject({
      word: { i: 2, text: "fängt", pos: "VERB" },
      split: { verb: "fängt", particle: "an", prefix: "an", base: "fangen" },
    });
  });

  it("looks nothing up for names and keeps the line", async () => {
    const { service, dictionary, vocabulary } = setup();
    expect(await service.lookup(ask(5))).toMatchObject({
      lemma: null,
      status: "unknown",
      entries: [],
      forms: [],
      gloss: null,
      line: { translation: LINE.translation },
    });
    expect(dictionary.fullEntries).not.toHaveBeenCalled();
    expect(vocabulary.status).not.toHaveBeenCalled();
  });

  it("uses the English gloss for English speakers without asking for a translation", async () => {
    const { service, dictionary } = setup({ ...LINE, nativeLanguage: "en" });
    expect(await service.lookup(ask(1))).toMatchObject({ gloss: "food", gloss_language: "en" });
    expect(dictionary.glossTranslations).not.toHaveBeenCalled();
  });

  it("returns null for a missing line or word position", async () => {
    expect(await setup(null).service.lookup(ask(1))).toBeNull();
    expect(await setup().service.lookup(ask(99))).toBeNull();
  });

  it("finds a verb phrase only with PHRASES_IN_LOOKUP on, with the gloss in the user's language when cached", async () => {
    const { service, phrases, dictionary } = setup();
    expect((await service.lookup(ask(1)))!.phrase).toBeNull();
    expect(phrases.index).not.toHaveBeenCalled();
    vi.stubEnv("PHRASES_IN_LOOKUP", "true");
    try {
      dictionary.glossTranslations.mockImplementation((async (_l: string, _t: string, keys: { word: string; pos: string; gloss: string }[]) =>
        new Map(keys.filter((k) => k.word === "Essen sagen").map((k) => [glossKey(k), "оголосити вечерю"]))) as never);
      expect((await service.lookup(ask(1)))!.phrase).toEqual({
        text: "Essen sagen",
        gloss: "оголосити вечерю",
        gloss_language: "uk",
        words: [
          { line_index: 7, i: 1, text: "Essen" },
          { line_index: 7, i: 4, text: "sagt" },
        ],
      });
      expect(phrases.index).toHaveBeenCalledWith("de");
      dictionary.glossTranslations.mockImplementation(async () => new Map());
      expect((await service.lookup(ask(4)))!.phrase).toMatchObject({ gloss: "to say a meal", gloss_language: "en" });
      expect((await service.lookup(ask(0)))!.phrase).toBeNull();
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

