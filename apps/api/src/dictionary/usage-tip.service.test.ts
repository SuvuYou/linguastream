import { NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { DictionaryEntry } from "@linguastream/contracts";
import { UsageTipService } from "./usage-tip.service";

const sense = (gloss: string, tags: string[] = [], example: string | null = null) => ({
  gloss,
  glosses: [gloss],
  tags,
  example,
  example_en: null,
});

const ENTRIES: DictionaryEntry[] = [
  {
    word: "Bock",
    pos: "noun",
    gender: "m",
    plural: "Böcke",
    flags: [],
    senses: [sense("billy goat"), sense("desire, mood", ["colloquial", "transitive"], "Ich hab keinen Bock."), sense("Austria tag", ["Austria", "colloquial"])],
    ipa: [],
    syllables: [],
  },
];

function setup({
  cached = null as { note: string | null } | null,
  limit = false,
  answer = { note: "Neutral word for a male goat." } as { note: string | null } | null,
  fail = false,
} = {}) {
  const dictionary = {
    fullEntries: vi.fn(async () => ENTRIES),
    usageNote: vi.fn(async () => cached),
    saveUsageNote: vi.fn(async () => {}),
  };
  const usage = {
    startAiCall: vi.fn(async () => {
      if (limit) throw new ServiceUnavailableException();
    }),
  };
  const ai = {
    usageNote: vi.fn(async () => {
      if (fail) throw new Error("boom");
      return answer;
    }),
  };
  return { service: new UsageTipService(dictionary, usage, ai), dictionary, usage, ai };
}

const request = (sense_index: number, entry_word = "Bock") => ({
  userId: "u1",
  language: "de",
  lemma: "Bock",
  nativeLanguage: "uk",
  entry_word,
  entry_pos: "noun",
  sense_index,
});

describe("UsageTipService", () => {
  it("answers from the dictionary tags without asking the AI", async () => {
    const { service, ai, usage, dictionary } = setup();
    expect(await service.tip(request(1))).toEqual({
      tip: { labels: ["colloquial"], note: null, source: "dictionary" },
      reason: null,
    });
    expect(await service.tip(request(2))).toEqual({
      tip: { labels: ["Austrian", "colloquial"], note: null, source: "dictionary" },
      reason: null,
    });
    expect(ai.usageNote).not.toHaveBeenCalled();
    expect(usage.startAiCall).not.toHaveBeenCalled();
    expect(dictionary.usageNote).not.toHaveBeenCalled();
  });

  it("asks the AI once for an unlabelled sense, from dictionary data, and caches the note", async () => {
    const { service, ai, usage, dictionary } = setup();
    expect(await service.tip(request(0))).toEqual({
      tip: { labels: [], note: "Neutral word for a male goat.", source: "ai" },
      reason: null,
    });
    expect(usage.startAiCall).toHaveBeenCalledWith("u1", "ai_usage_tip");
    expect(ai.usageNote).toHaveBeenCalledWith({ word: "Bock", pos: "noun", gloss: "billy goat", example: null }, "de", "uk");
    expect(dictionary.saveUsageNote).toHaveBeenCalledWith(
      "de",
      "uk",
      { word: "Bock", pos: "noun", gloss: "billy goat" },
      "Neutral word for a male goat.",
    );
  });

  it("caches 'nothing notable' too, and shows no tip for it", async () => {
    const { service, dictionary } = setup({ answer: { note: null } });
    expect(await service.tip(request(0))).toEqual({ tip: null, reason: null });
    expect(dictionary.saveUsageNote).toHaveBeenCalledWith("de", "uk", expect.anything(), null);
  });

  it("serves the cache without counting an AI call", async () => {
    const hit = setup({ cached: { note: "Cached." } });
    expect((await hit.service.tip(request(0))).tip).toEqual({ labels: [], note: "Cached.", source: "ai" });
    const empty = setup({ cached: { note: null } });
    expect(await empty.service.tip(request(0))).toEqual({ tip: null, reason: null });
    for (const { usage, ai } of [hit, empty]) {
      expect(usage.startAiCall).not.toHaveBeenCalled();
      expect(ai.usageNote).not.toHaveBeenCalled();
    }
  });

  it("says why there is no tip when over the limit or the AI fails, and caches nothing", async () => {
    const over = setup({ limit: true });
    expect(await over.service.tip(request(0))).toEqual({ tip: null, reason: "limit" });
    expect(over.ai.usageNote).not.toHaveBeenCalled();
    const failed = setup({ fail: true });
    expect(await failed.service.tip(request(0))).toEqual({ tip: null, reason: "unavailable" });
    const garbled = setup({ answer: null });
    expect(await garbled.service.tip(request(0))).toEqual({ tip: null, reason: "unavailable" });
    for (const { dictionary } of [over, failed, garbled]) expect(dictionary.saveUsageNote).not.toHaveBeenCalled();
  });

  it("is a 404 for a sense the dictionary doesn't have", async () => {
    const { service } = setup();
    await expect(service.tip(request(9))).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.tip(request(0, "Ziege"))).rejects.toBeInstanceOf(NotFoundException);
  });
});
