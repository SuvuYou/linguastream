import { WordConnections } from "@linguastream/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { mockDeleteConnection, mockWordConnections, resetMockVocabulary } from "./vocabulary";
import { MOCK_VIDEO_IDS, mockVideos } from "./watch";
import { mockSaveWord, mockWordIdOf, resetMockWordStatuses } from "./words";

describe("word connections mocks", () => {
  beforeEach(() => {
    resetMockVocabulary();
    resetMockWordStatuses();
  });

  it("list the saved places of a word and delete one", () => {
    const videoId = MOCK_VIDEO_IDS.normal;
    const line = mockVideos[videoId]!.lines.find((l) => l.words.some((w) => w.lemma === "Hafen"))!;
    mockSaveWord(videoId, line, line.words.find((w) => w.lemma === "Hafen")!.i);
    const wordId = mockWordIdOf("Hafen");

    const page = WordConnections.parse(mockWordConnections(wordId, 0));
    expect(page.total).toBe(1);
    const saved = page.videos[0]!.connections[0]!;
    expect(saved.sentence.slice(saved.marks[0]!.start, saved.marks[0]!.end)).toBe("Hafen");

    expect(mockDeleteConnection(wordId, saved.id)).toEqual({ word_id: wordId, connections: 0 });
    expect(mockDeleteConnection(wordId, saved.id)).toBeUndefined();
    expect(mockWordConnections(wordId, 0)!.videos).toEqual([]);
    expect(mockWordConnections("0190f3c2-7d1a-7c00-8a00-00000000dead", 0)).toBeUndefined();
  });
});
