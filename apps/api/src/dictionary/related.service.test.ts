import { ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { GlossItem, MissingWordAnswer, MissingWordItem } from "../ai/prompts/glosses";
import type { DictionaryRepository, StoredRelations, StoredTerm } from "./dictionary.repository";
import { glossKey } from "./dictionary.repository";
import { RelatedService } from "./related.service";
import type { EntrySummary } from "./word-pack";

const term = (word: string, note: string | null = null, tags: string[] = []): StoredTerm => ({ word, tags, note });
const summary = (word: string, pos: string, firstGloss: string): EntrySummary => ({
  word,
  pos,
  gender: null,
  plural: null,
  flags: [],
  senseCount: 1,
  firstGloss,
  firstExample: null,
});

const ANFANGEN: StoredRelations = {
  word: "anfangen",
  pos: "verb",
  phrases: [term("von vorn anfangen"), term("klein anfangen", "to start small")],
  synonyms: [term("beginnen"), term("starten")],
  antonyms: [term("aufhören")],
  related: [term("Anfänger"), term("Anfang"), term("Anfangszeit")],
};

function setup({ native = "uk", relations = [ANFANGEN], thesaurus = [term("beginnen"), term("loslegen", null, ["colloquial"]), term("Anfangen")] } = {}) {
  const dictionary = {
    relations: vi.fn(async () => relations),
    thesaurusSynonyms: vi.fn(async () => thesaurus),
    ranks: vi.fn(async () => new Map([["Anfang", 312], ["Anfänger", 4810], ["starten", 900], ["beginnen", 700]])),
    entries: vi.fn(
      async () =>
        new Map([
          ["anfang", [summary("Anfang", "noun", "start, beginning")]],
          ["anfänger", [summary("Anfänger", "noun", "beginner (person)")]],
          ["beginnen", [summary("beginnen", "verb", "to begin; to start")]],
          ["aufhören", [summary("aufhören", "verb", "to stop")]],
        ]),
    ),
    glossTranslations: vi.fn(async () => new Map([[glossKey({ word: "Anfang", pos: "noun", gloss: "start, beginning" }), "початок"]])),
    saveGlossTranslations: vi.fn(async () => {}),
    aiWords: vi.fn(async () => new Map([["starten", { pos: "verb", gender: null, gloss: "стартувати", parts: [] }]])),
    saveAiWords: vi.fn(async () => {}),
  };
  const users = { findProfile: vi.fn(async () => ({ nativeLanguage: native }) as never) };
  const usage = { startAiCall: vi.fn(async () => {}) };
  const ai = {
    translateGlosses: vi.fn(async (items: GlossItem[]) => new Map(items.map((item, i) => [i, `${item.word}-uk`]))),
    describeMissing: vi.fn(
      async (items: MissingWordItem[]) =>
        new Map<number, MissingWordAnswer>(items.map((item, i) => [i, { pos: "phrase", gender: null, gloss: `${item.word}-ai`, parts: [] }])),
    ),
  };
  const service = new RelatedService(dictionary as unknown as DictionaryRepository, users, usage, ai);
  return { service, dictionary, users, usage, ai };
}

describe("RelatedService", () => {
  it("merges thesaurus synonyms without repeats, orders by frequency and gives every item a meaning", async () => {
    const { service, dictionary, ai, usage } = setup();
    const [entry] = await service.related("user-1", "de", "anfangen");

    expect(entry!.synonyms.map((t) => [t.word, t.gloss, t.gloss_source, t.rank, t.tags])).toEqual([
      ["beginnen", "beginnen-uk", "dictionary", 700, []],
      ["starten", "стартувати", "ai", 900, []],
      ["loslegen", "loslegen-ai", "ai", null, ["colloquial"]],
    ]);
    expect(entry!.related.map((t) => [t.word, t.gloss, t.rank])).toEqual([
      ["Anfang", "початок", 312],
      ["Anfänger", "Anfänger-uk", 4810],
      ["Anfangszeit", "Anfangszeit-ai", null],
    ]);
    expect(entry!.phrases.map((t) => t.gloss)).toEqual(["von vorn anfangen-ai", "klein anfangen-ai"]);

    expect(ai.translateGlosses).toHaveBeenCalledTimes(1);
    expect(vi.mocked(ai.translateGlosses).mock.calls[0]![0].map((i) => i.word).sort()).toEqual(["Anfänger", "aufhören", "beginnen"]);
    expect(vi.mocked(ai.describeMissing).mock.calls[0]![0].map((i) => i.word).sort()).toEqual([
      "Anfangszeit",
      "klein anfangen",
      "loslegen",
      "von vorn anfangen",
    ]);
    expect(usage.startAiCall).toHaveBeenCalledTimes(2);
    expect(usage.startAiCall).toHaveBeenLastCalledWith(expect.any(String), "ai_related");
    expect(dictionary.saveGlossTranslations).toHaveBeenCalledWith("de", "uk", expect.arrayContaining([{ word: "beginnen", pos: "verb", gloss: "to begin", text: "beginnen-uk" }]));
    expect(dictionary.saveAiWords).toHaveBeenCalledWith("de", "uk", expect.arrayContaining([expect.objectContaining({ lemma: "loslegen", gloss: "loslegen-ai" })]));
  });

  it("caps each group and adds thesaurus synonyms to the main entry only", async () => {
    const many = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => term(`${prefix}${i}`));
    const big: StoredRelations = { word: "x", pos: "noun", phrases: many("p ", 20), synonyms: many("s", 20), antonyms: many("a", 20), related: many("r", 40) };
    const { service } = setup({ relations: [big, { ...big, pos: "verb", synonyms: [] }], thesaurus: [term("t")] });
    const [main, second] = await service.related("user-1", "de", "x");
    expect([main!.phrases.length, main!.synonyms.length, main!.antonyms.length, main!.related.length]).toEqual([12, 8, 6, 20]);
    expect(second!.synonyms).toEqual([]);
  });

  it("asks nothing when everything is known, and skips translation for English", async () => {
    const { service, ai, usage } = setup({ native: "en", relations: [{ ...ANFANGEN, phrases: [], synonyms: [term("beginnen")], related: [term("Anfang")] }], thesaurus: [] });
    const [entry] = await service.related("user-1", "de", "anfangen");
    expect(entry!.synonyms[0]!.gloss).toBe("to begin");
    expect(ai.translateGlosses).not.toHaveBeenCalled();
    expect(ai.describeMissing).not.toHaveBeenCalled();
    expect(usage.startAiCall).not.toHaveBeenCalled();
  });

  it("falls back to dictionary meanings and notes when the quota refuses or Gemini fails", async () => {
    const { service, usage, ai, dictionary } = setup();
    usage.startAiCall.mockRejectedValueOnce(new ServiceUnavailableException());
    ai.describeMissing.mockRejectedValueOnce(new Error("Gemini down"));
    const [entry] = await service.related("user-1", "de", "anfangen");
    expect(ai.translateGlosses).not.toHaveBeenCalled();
    expect(entry!.related.map((t) => t.gloss)).toEqual(["початок", "beginner", null]);
    expect(entry!.phrases.map((t) => [t.gloss, t.gloss_source])).toEqual([
      [null, null],
      ["to start small", "dictionary"],
    ]);
    expect(dictionary.saveGlossTranslations).not.toHaveBeenCalled();
    expect(dictionary.saveAiWords).not.toHaveBeenCalled();
  });

  it("returns nothing for words without entries", async () => {
    const { service, dictionary } = setup({ relations: [] });
    expect(await service.related("user-1", "de", "Katze")).toEqual([]);
    expect(dictionary.entries).not.toHaveBeenCalled();
  });
});
