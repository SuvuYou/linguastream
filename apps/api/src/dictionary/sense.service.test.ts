import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { DictionaryEntry } from "@linguastream/contracts";
import type { DictionaryRepository } from "./dictionary.repository";
import type { SenseRepository, StoredPick } from "./sense.repository";
import { SenseService, sentenceHash } from "./sense.service";
import type { LookupLine, WordLookupRepository } from "./word-lookup.repository";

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
  lineId: "line-1",
  startMs: 0,
  endMs: 900,
  youtubeVideoId: "yt",
  videoTitle: "T",
  language: "de",
  nativeLanguage: "uk",
  text: "Ich mag es, aber es ist teuer.",
  translation: null,
  words: [
    { i: 3, text: "aber", start_ms: 0, lemma: "aber", pos: "CCONJ" },
    { i: 5, text: "ist", start_ms: 0, lemma: "sein", pos: "AUX" },
    { i: 6, text: "teuer.", start_ms: 0, lemma: "teuer", pos: "ADJ" },
    { i: 7, text: "Anna", start_ms: 0, lemma: "Anna", pos: "PROPN" },
    { i: 8, text: "Beste", start_ms: 0, lemma: "Beste", pos: "NOUN" },
  ],
  nearbyWords: [],
  nearbyLines: [],
};

const ENTRIES: Record<string, DictionaryEntry[]> = {
  aber: [entry("aber", "adv", ["again"]), entry("aber", "conj", ["but", "however"])],
  teuer: [entry("teuer", "adj", ["expensive"])],
  Beste: [entry("Beste", "noun", ["nominalization of gut"])],
  sein: [],
};

function setup({ stored = null as StoredPick | null, limit = false, answer = { n: 2, gloss: "але" } as { n: number; gloss: string | null } | null } = {}) {
  const senses = { find: vi.fn(async () => stored), save: vi.fn(async () => {}), markConnections: vi.fn(async () => {}) };
  const usage = {
    startAiCall: vi.fn(async () => {
      if (limit) throw new ServiceUnavailableException();
    }),
  };
  const ai = { pickSense: vi.fn(async () => answer) };
  const service = new SenseService(
    { line: vi.fn(async () => LINE) } as unknown as WordLookupRepository,
    { fullEntries: vi.fn(async (_l: string, lemma: string) => ENTRIES[lemma] ?? []) } as unknown as DictionaryRepository,
    senses as unknown as SenseRepository,
    usage,
    ai,
  );
  return { service, senses, usage, ai };
}

const at = (i: number) => ({ userId: "u1", videoId: VIDEO, index: 0, i });
const key = { userId: "u1", language: "de", lemma: "aber", sentenceHash: sentenceHash(LINE.text) };

describe("SenseService", () => {
  it("asks Gemini once with numbered senses and stores the pick for the user and sentence", async () => {
    const { service, senses, ai, usage } = setup();
    const pick = { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "але", source: "ai" };
    expect(await service.get(at(3))).toEqual({ pick, reason: null });
    expect(usage.startAiCall).toHaveBeenCalledWith("u1", "ai_meaning");
    expect(ai.pickSense).toHaveBeenCalledWith(
      {
        sentence: LINE.text,
        word: "aber",
        lemma: "aber",
        senses: [
          { n: 1, pos: "adv", gloss: "again" },
          { n: 2, pos: "conj", gloss: "but" },
          { n: 3, pos: "conj", gloss: "however" },
        ],
      },
      "de",
      "uk",
    );
    expect(senses.save).toHaveBeenCalledWith(key, pick);
    expect(senses.markConnections).toHaveBeenCalledWith(key, "line-1", pick, false);
  });

  it("answers from the cache, from a single sense or with no entry, without calling Gemini", async () => {
    const stored: StoredPick = { entry_word: "aber", entry_pos: "conj", sense_index: 1, gloss: null, source: "user" };
    const cached = setup({ stored });
    expect(await cached.service.get(at(3))).toEqual({ pick: stored, reason: null });
    const { service, ai, usage } = setup();
    expect(await service.get(at(6))).toEqual({
      pick: { entry_word: "teuer", entry_pos: "adj", sense_index: 0, gloss: null, source: "single" },
      reason: null,
    });
    expect(await service.get(at(5))).toEqual({ pick: null, reason: "no_entry" });
    expect(await service.get(at(7))).toBeNull();
    expect(ai.pickSense).not.toHaveBeenCalled();
    expect(usage.startAiCall).not.toHaveBeenCalled();
  });

  it("falls back to the dictionary at the AI limit or when Gemini fails", async () => {
    const limited = setup({ limit: true });
    expect(await limited.service.get(at(3))).toEqual({ pick: null, reason: "limit" });
    expect(limited.ai.pickSense).not.toHaveBeenCalled();
    const broken = setup({ answer: null });
    expect(await broken.service.get(at(3))).toEqual({ pick: null, reason: "unavailable" });
    expect(broken.senses.save).not.toHaveBeenCalled();
    const failing = setup();
    failing.ai.pickSense.mockRejectedValueOnce(new Error("GEMINI_503"));
    expect(await failing.service.get(at(3))).toEqual({ pick: null, reason: "unavailable" });
  });

  it("lets the learner choose another sense and marks saved connections", async () => {
    const { service, senses } = setup();
    const choice = { entry_word: "aber", entry_pos: "adv", sense_index: 0 };
    const pick = { ...choice, gloss: null, source: "user" };
    expect(await service.set(at(3), choice)).toEqual({ pick, reason: null });
    expect(senses.save).toHaveBeenCalledWith(key, pick);
    expect(senses.markConnections).toHaveBeenCalledWith(key, "line-1", pick, true);
    expect(await service.set(at(3), { ...choice, sense_index: 4 })).toBe("invalid");
    expect(await service.set(at(3), { ...choice, entry_pos: "noun" })).toBe("invalid");
    expect(await service.set(at(7), choice)).toBeNull();
  });

  it("still asks for a context translation when the only sense is a grammatical relation", async () => {
    const { service, ai } = setup({ answer: { n: 1, gloss: "найкраще" } });
    expect(await service.get(at(8))).toEqual({
      pick: { entry_word: "Beste", entry_pos: "noun", sense_index: 0, gloss: "найкраще", source: "ai" },
      reason: null,
    });
    expect(ai.pickSense).toHaveBeenCalledWith(
      expect.objectContaining({ lemma: "Beste", senses: [{ n: 1, pos: "noun", gloss: "nominalization of gut" }] }),
      "de",
      "uk",
    );
  });
});
