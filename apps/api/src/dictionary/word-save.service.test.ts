import { describe, expect, it, vi } from "vitest";
import type { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import type { LookupLine, WordLookupRepository } from "./word-lookup.repository";
import { WordSaveService, grammarOf, splitPartner } from "./word-save.service";

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";

const LINE: LookupLine = {
  lineId: "line-7",
  startMs: 7000,
  endMs: 9000,
  youtubeVideoId: "yt-1",
  videoTitle: "Ein Tag",
  language: "de",
  nativeLanguage: "uk",
  text: "Wir fangen an, sagt Anna.",
  translation: "Ми починаємо, каже Анна.",
  words: [
    { i: 0, text: "Wir", start_ms: 0, lemma: "wir", pos: "PRON" },
    { i: 1, text: "fangen", start_ms: 100, lemma: "anfangen", pos: "VERB", morph: "Number=Plur|Person=1" },
    { i: 2, text: "an,", start_ms: 200, lemma: "anfangen", pos: "ADP", particle_of: 1 },
    { i: 4, text: "Anna.", start_ms: 400, lemma: "Anna", pos: "PROPN" },
  ],
  nearbyWords: [],
  nearbyLines: [],
};

function setup(line: LookupLine | null = LINE) {
  const lookups = { line: vi.fn(async () => line) };
  const saved = { language: "de", lemma: "anfangen", status: "learning" as const, connections: 1, already_saved: false };
  const vocabulary = { save: vi.fn(async () => saved) };
  const meaning = { entry_word: "anfangen", entry_pos: "verb", sense_index: 0, gloss: "починати", source: "ai" as const };
  const senses = { pickFor: vi.fn(async (_u: string, _l: string, lemma: string) => (lemma === "anfangen" ? meaning : null)) };
  const service = new WordSaveService(
    lookups as unknown as WordLookupRepository,
    vocabulary as unknown as VocabularyRepository,
    senses,
  );
  return { service, vocabulary, saved };
}

const ask = (i: number) => ({ userId: "u1", videoId: VIDEO, index: 7, i });

describe("WordSaveService", () => {
  it("saves the word with the line as its connection", async () => {
    const { service, vocabulary, saved } = setup();
    expect(await service.save(ask(1))).toBe(saved);
    expect(vocabulary.save).toHaveBeenCalledWith("u1", {
      language: "de",
      lemma: "anfangen",
      connection: {
        videoId: VIDEO,
        lineId: "line-7",
        nextLineId: null,
        youtubeVideoId: "yt-1",
        videoTitle: "Ein Tag",
        startMs: 7000,
        endMs: 9000,
        sentence: LINE.text,
        translation: LINE.translation,
        pos: "VERB",
        grammar: { Number: "Plur", Person: "1" },
        meaning: { entry_word: "anfangen", entry_pos: "verb", sense_index: 0, gloss: "починати", source: "ai" },
      },
    });
  });

  it("saves the verb from its particle, and nothing for names, missing words or lines", async () => {
    const { service, vocabulary } = setup();
    await service.save(ask(2));
    expect(vocabulary.save).toHaveBeenLastCalledWith("u1", expect.objectContaining({ lemma: "anfangen" }));
    expect(await service.save(ask(4))).toBeNull();
    expect(await service.save(ask(9))).toBeNull();
    expect(await setup(null).service.save(ask(1))).toBeNull();
  });

  describe("a separable verb split over two lines", () => {
    const PREVIOUS = {
      index: 6,
      lineId: "line-6",
      startMs: 5000,
      endMs: 7000,
      text: "Ich bin da echt",
      translation: "Я там справді",
      words: [
        { i: 10, text: "Ich", start_ms: 0, lemma: "ich", pos: "PRON" },
        { i: 11, text: "fiel", start_ms: 100, lemma: "hinfallen", pos: "VERB" },
      ],
    };
    const NEXT = { ...PREVIOUS, index: 8, lineId: "line-8", startMs: 9000, endMs: 11000, text: "Hallo.", translation: "Привіт.", words: [] };
    const SPLIT: LookupLine = {
      ...LINE,
      text: "hin. Das kann also nicht das Beste sein.",
      translation: "Отже, це не найкраще.",
      words: [{ i: 12, text: "hin.", start_ms: 0, lemma: "hinfallen", pos: "ADP", particle_of: 11 }],
      nearbyLines: [PREVIOUS, NEXT],
    };

    it("saves both lines from the particle: joined sentence and translation, clip over both", async () => {
      const { service, vocabulary } = setup(SPLIT);
      await service.save(ask(12));
      expect(vocabulary.save).toHaveBeenCalledWith(
        "u1",
        expect.objectContaining({
          lemma: "hinfallen",
          connection: expect.objectContaining({
            lineId: "line-6",
            nextLineId: "line-7",
            startMs: 5000,
            endMs: 9000,
            sentence: "Ich bin da echt hin. Das kann also nicht das Beste sein.",
            translation: "Я там справді Отже, це не найкраще.",
          }),
        }),
      );
    });

    it("saves both lines from the verb, with no translation when one line has none", async () => {
      const verbLine: LookupLine = {
        ...LINE,
        index: 6,
        lineId: "line-6",
        startMs: 5000,
        endMs: 7000,
        text: PREVIOUS.text,
        translation: PREVIOUS.translation,
        words: PREVIOUS.words,
        nearbyLines: [{ ...SPLIT, index: 7, lineId: "line-7", startMs: 7000, endMs: 9000, translation: null }],
      } as LookupLine;
      const { service, vocabulary } = setup(verbLine);
      await service.save({ ...ask(11), index: 6 });
      expect(vocabulary.save).toHaveBeenCalledWith(
        "u1",
        expect.objectContaining({
          connection: expect.objectContaining({ lineId: "line-6", nextLineId: "line-7", endMs: 9000, translation: null }),
        }),
      );
    });

    it("finds the partner line only for a split verb", () => {
      expect(splitPartner(SPLIT.words[0]!, SPLIT.nearbyLines)?.lineId).toBe("line-6");
      expect(splitPartner(PREVIOUS.words[1]!, [{ ...NEXT, words: SPLIT.words }])?.lineId).toBe("line-8");
      expect(splitPartner(LINE.words[1]!, [PREVIOUS, NEXT])).toBeNull();
      expect(splitPartner(LINE.words[0]!, [PREVIOUS])).toBeNull();
    });
  });

  it("reads spaCy morphology into an object", () => {
    expect(grammarOf("Case=Nom|Gender=Masc|Number=Sing")).toEqual({ Case: "Nom", Gender: "Masc", Number: "Sing" });
    expect(grammarOf("broken|=x")).toEqual({});
    expect(grammarOf(null)).toEqual({});
  });
});
