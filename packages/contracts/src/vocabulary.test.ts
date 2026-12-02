import { describe, expect, it } from "vitest";
import {
  UpdateVocabularyWord,
  WordConnections,
  deleteConnectionRoute,
  getVocabularyWordRoute,
  getWordConnectionsRoute,
  updateVocabularyWordRoute,
} from "./vocabulary.js";

describe("vocabulary word contracts", () => {
  it("reads and patches one word by id", () => {
    expect([getVocabularyWordRoute.method, getVocabularyWordRoute.path]).toEqual(["GET", "/api/vocabulary/words/:wordId"]);
    expect(updateVocabularyWordRoute.method).toBe("PATCH");
    expect(getVocabularyWordRoute.params!.safeParse({ wordId: "nope" }).success).toBe(false);
  });

  it("trims texts and allows clearing them", () => {
    expect(UpdateVocabularyWord.parse({ own_translation: "  absolutely ", note: null })).toEqual({
      own_translation: "absolutely",
      note: null,
    });
    expect(
      UpdateVocabularyWord.parse({
        sense_translation: { entry_word: "aber", entry_pos: "adv", sense_index: 1, gloss: "again", text: null },
      }).sense_translation?.text,
    ).toBeNull();
  });

  it("rejects an empty update and too long texts", () => {
    expect(UpdateVocabularyWord.safeParse({}).success).toBe(false);
    expect(UpdateVocabularyWord.safeParse({ own_translation: "x".repeat(201) }).success).toBe(false);
    expect(UpdateVocabularyWord.safeParse({ note: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("word connections contracts", () => {
  const id = "0190f3c2-7d1a-7c00-8a00-000000000001";

  it("pages connections and deletes one", () => {
    expect(getWordConnectionsRoute.path).toBe("/api/vocabulary/words/:wordId/connections");
    expect(getWordConnectionsRoute.query!.parse({})).toEqual({ page: 0 });
    expect(getWordConnectionsRoute.query!.safeParse({ page: "-1" }).success).toBe(false);
    expect([deleteConnectionRoute.method, deleteConnectionRoute.path]).toEqual([
      "DELETE",
      "/api/vocabulary/words/:wordId/connections/:connectionId",
    ]);
    expect(deleteConnectionRoute.params!.safeParse({ wordId: id, connectionId: "x" }).success).toBe(false);
  });

  it("accepts connections grouped by video, removed ones without a video", () => {
    const connection = {
      id,
      start_ms: 1000,
      end_ms: 2000,
      sentence: "Das musst du unbedingt probieren.",
      translation: "You absolutely have to try that.",
      marks: [{ start: 13, end: 22 }],
      meaning: { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely" },
    };
    const page = {
      word_id: id,
      lemma: "unbedingt",
      total: 2,
      page: 0,
      page_size: 20,
      video_total: 2,
      videos: [
        { video_id: id, youtube_video_id: "yt", title: "Kochen mit Oma", channel_name: null, removed: false, connections: [connection] },
        { video_id: null, youtube_video_id: null, title: "Removed videos", channel_name: null, removed: true, connections: [{ ...connection, meaning: null }] },
      ],
    };
    expect(WordConnections.parse(page)).toEqual(page);
  });
});
