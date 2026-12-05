import { describe, expect, it } from "vitest";
import {
  UpdateVocabularyWord,
  NotebookPage,
  WordConnections,
  deleteConnectionRoute,
  deleteVocabularyWordRoute,
  listVocabularyRoute,
  getVocabularyWordRoute,
  BULK_WORDS_MAX,
  bulkWordsRoute,
  exportWordsRoute,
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

describe("notebook contracts", () => {
  const query = listVocabularyRoute.query!;

  it("defaults to the newest words on the first page and trims the search", () => {
    expect(listVocabularyRoute.path).toBe("/api/vocabulary/words");
    expect([deleteVocabularyWordRoute.method, deleteVocabularyWordRoute.path]).toEqual(["DELETE", "/api/vocabulary/words/:wordId"]);
    expect(query.parse({})).toEqual({ sort: "newest", page: 0 });
    expect(query.parse({ q: " hafen ", status: "learning", saved: "no", from: "2026-11-01", to: "2026-11-30", sort: "az", page: "2" })).toEqual({
      q: "hafen",
      saved: "no",
      status: "learning",
      from: "2026-11-01",
      to: "2026-11-30",
      sort: "az",
      page: 2,
    });
  });

  it("takes one part of speech, gender and verb feature", () => {
    expect(query.parse({ pos: "noun", gender: "f" })).toMatchObject({ pos: "noun", gender: "f" });
    expect(query.parse({ pos: "verb", verb: "sein" })).toMatchObject({ pos: "verb", verb: "sein" });
    expect(query.parse({ pos: "other" }).pos).toBe("other");
  });

  it("rejects bad filters", () => {
    for (const bad of [
      { status: "mastered" },
      { video: "x" },
      { list: "x" },
      { q: "a".repeat(101) },
      { from: "1.11.2026" },
      { from: "2026-12-02", to: "2026-12-01" },
      { sort: "random" },
      { saved: "maybe" },
      { page: "-1" },
      { pos: "pronoun" },
      { gender: "masculine" },
      { verb: "strong" },
    ])
      expect(query.safeParse(bad).success).toBe(false);
  });

  it("accepts a page of words", () => {
    const id = "0190f3c2-7d1a-7c00-8a00-000000000001";
    const page = {
      items: [
        {
          word_id: id,
          lemma: "unbedingt",
          status: "learning",
          pos: "adv",
          gloss: "absolutely",
          gloss_language: "en",
          gloss_own: false,
          rank: 1240,
          added_at: "2026-11-20T10:00:00.000Z",
          connections: 3,
          latest: { id, video_id: id, youtube_video_id: "yt", video_title: "Ein Tag", start_ms: 17000, sentence: "Unbedingt.", marks: [{ start: 0, end: 9 }] },
          lists: [{ id, name: "Hamburg trip", icon: "H", color: "#83BAE7" }],
        },
      ],
      page: 0,
      page_size: 25,
      total: 1,
      counts: { all: 1, unknown: 0, learning: 1, known: 0, ignored: 0 },
      vocabulary_total: 128,
      video: { id, title: "Ein Tag", youtube_video_id: "yt", channel_name: null },
      lists: [{ id, name: "Hamburg trip", icon: "H", color: "#83BAE7", count: 18 }],
    };
    expect(NotebookPage.parse(page)).toEqual(page);
  });
});

describe("bulk contracts", () => {
  const id = "0190f3c2-7d1a-7c00-8a00-000000000001";
  const other = "0190f3c2-7d1a-7c00-8a00-000000000002";

  it("takes up to 500 distinct word ids and one action", () => {
    const body = bulkWordsRoute.body!;
    expect([bulkWordsRoute.method, bulkWordsRoute.path]).toEqual(["POST", "/api/vocabulary/words/bulk"]);
    expect(body.safeParse({ word_ids: [id, other], action: { type: "set_status", status: "known" } }).success).toBe(true);
    expect(body.safeParse({ word_ids: [id], action: { type: "add_to_list", list_id: other } }).success).toBe(true);
    expect(body.safeParse({ word_ids: [id], action: { type: "delete" } }).success).toBe(true);
    expect(body.safeParse({ word_ids: [], action: { type: "delete" } }).success).toBe(false);
    expect(body.safeParse({ word_ids: [id, id], action: { type: "delete" } }).success).toBe(false);
    expect(body.safeParse({ word_ids: [id], action: { type: "set_status", status: "great" } }).success).toBe(false);
    expect(body.safeParse({ word_ids: [id], action: { type: "rename" } }).success).toBe(false);
    const many = Array.from({ length: BULK_WORDS_MAX + 1 }, (_, i) => `0190f3c2-7d1a-7c00-8a00-${String(i).padStart(12, "0")}`);
    expect(body.safeParse({ word_ids: many, action: { type: "delete" } }).success).toBe(false);
  });

  it("exports by word ids", () => {
    expect([exportWordsRoute.method, exportWordsRoute.path]).toEqual(["POST", "/api/vocabulary/words/export"]);
    expect(exportWordsRoute.body!.safeParse({ word_ids: [id] }).success).toBe(true);
  });
});
