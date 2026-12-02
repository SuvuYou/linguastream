import { WordPlaces } from "@linguastream/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { mockDeleteConnection, mockWordPlaces, resetMockVocabulary } from "./vocabulary";
import { MOCK_VIDEO_IDS, mockVideos } from "./watch";
import { mockSaveWord, mockWordIdOf, resetMockWordStatuses } from "./words";

describe("word places mocks", () => {
  beforeEach(() => {
    resetMockVocabulary();
    resetMockWordStatuses();
  });

  it("list every line with the word, the saved ones on the card, and take one off", () => {
    const videoId = MOCK_VIDEO_IDS.normal;
    const line = mockVideos[videoId]!.lines.find((l) => l.words.some((w) => w.lemma === "Hafen"))!;
    mockSaveWord(videoId, line, line.words.find((w) => w.lemma === "Hafen")!.i);
    const wordId = mockWordIdOf("Hafen");

    const page = WordPlaces.parse(mockWordPlaces(wordId, 0));
    expect(page.totals.on_card).toBe(1);
    expect(page.totals.places).toBeGreaterThan(1);
    const saved = page.videos.flatMap((v) => v.places).find((p) => p.on_card)!;
    expect(saved.sentence.slice(saved.marks[0]!.start, saved.marks[0]!.end)).toBe("Hafen");

    expect(mockDeleteConnection(wordId, saved.connection_id!)).toEqual({ word_id: wordId, on_card: 0 });
    expect(mockDeleteConnection(wordId, saved.connection_id!)).toBeUndefined();
    expect(mockWordPlaces("0190f3c2-7d1a-7c00-8a00-00000000dead", 0)).toBeUndefined();
  });
});
