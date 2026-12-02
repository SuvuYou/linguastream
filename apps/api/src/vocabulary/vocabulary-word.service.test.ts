import { BadRequestException } from "@nestjs/common";
import { VocabularyWordService } from "./vocabulary-word.service";
import type { VocabularyRepository, WordRow } from "./vocabulary.repository";

const ID = (n: number) => `0190f3c2-7d1a-7c00-8a00-00000000000${n}`;

const row = (): WordRow => ({
  id: ID(1),
  language: "de",
  lemma: "aber",
  status: "learning",
  ownTranslation: null,
  senseTranslations: [
    { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "but", text: "але" },
    { entry_word: "aber", entry_pos: "adv", sense_index: 1, gloss: "again", text: "знову" },
  ],
  note: null,
  frontConnectionId: null,
  placesTotal: 1,
  places: [
    {
      id: ID(2),
      videoId: ID(3),
      youtubeVideoId: "yt-1",
      videoTitle: "Ein Tag",
      startMs: 1000,
      endMs: 1900,
      sentence: "Aber gern.",
      translation: null,
      pos: "CCONJ",
      meaning: { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "але", source: "ai" },
      line: { words: [{ i: 0, text: "Aber", start_ms: 0, lemma: "aber", pos: "CCONJ" }] },
    },
  ],
});

function setup(found: WordRow | null = row()) {
  let current = found;
  const vocabulary = {
    word: vi.fn(async () => current),
    hasConnection: vi.fn(async (_w: string, id: string) => id === ID(2)),
    update: vi.fn(async (_w: string, changes: Record<string, unknown>) => {
      if (current) current = { ...current, ...changes } as WordRow;
    }),
  };
  return { service: new VocabularyWordService(vocabulary as unknown as VocabularyRepository), vocabulary };
}

describe("VocabularyWordService", () => {
  it("returns the word with its places, highlighted and with their meaning", async () => {
    const { service } = setup();
    const detail = await service.get("u1", ID(1));
    expect(detail).toMatchObject({ word_id: ID(1), lemma: "aber", places_total: 1, front_connection_id: null });
    expect(detail!.places[0]).toMatchObject({
      sentence: "Aber gern.",
      highlight: ["Aber"],
      meaning: { entry_word: "aber", entry_pos: "conj", sense_index: 0 },
    });
    expect(detail!.sense_translations).toHaveLength(2);
  });

  it("replaces one sense's translation and keeps the others", async () => {
    const { service, vocabulary } = setup();
    await service.update("u1", ID(1), {
      sense_translation: { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "but", text: "проте" },
    });
    expect(vocabulary.update).toHaveBeenCalledWith(ID(1), {
      senseTranslations: [
        { entry_word: "aber", entry_pos: "adv", sense_index: 1, gloss: "again", text: "знову" },
        { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "but", text: "проте" },
      ],
    });
  });

  it("resets a sense to the dictionary and turns empty texts into null", async () => {
    const { service, vocabulary } = setup();
    await service.update("u1", ID(1), {
      own_translation: "",
      note: "",
      sense_translation: { entry_word: "aber", entry_pos: "adv", sense_index: 1, gloss: "again", text: null },
    });
    expect(vocabulary.update).toHaveBeenCalledWith(ID(1), {
      ownTranslation: null,
      note: null,
      senseTranslations: [{ entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "but", text: "але" }],
    });
  });

  it("pins a place of this word only", async () => {
    const { service, vocabulary } = setup();
    await service.update("u1", ID(1), { front_connection_id: ID(2) });
    expect(vocabulary.update).toHaveBeenCalledWith(ID(1), { frontConnectionId: ID(2) });
    await expect(service.update("u1", ID(1), { front_connection_id: ID(9) })).rejects.toBeInstanceOf(BadRequestException);
    await service.update("u1", ID(1), { front_connection_id: null });
    expect(vocabulary.update).toHaveBeenLastCalledWith(ID(1), { frontConnectionId: null });
  });

  it("returns null for a word that isn't the user's saved word", async () => {
    const { service, vocabulary } = setup(null);
    expect(await service.get("u1", ID(1))).toBeNull();
    expect(await service.update("u1", ID(1), { note: "x" })).toBeNull();
    expect(vocabulary.update).not.toHaveBeenCalled();
  });
});
