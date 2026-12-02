import { describe, expect, it } from "vitest";
import { SEARCH_QUERY_MAX, SearchPage, searchLibraryRoute } from "./search.js";

const query = searchLibraryRoute.query!;

describe("search contract", () => {
  it("is GET /api/library/search", () => {
    expect([searchLibraryRoute.method, searchLibraryRoute.path]).toEqual(["GET", "/api/library/search"]);
  });

  it("trims the query and defaults to the first page", () => {
    expect(query.parse({ q: " keine Ahnung " })).toEqual({ q: "keine Ahnung", page: 0, in: "original" });
    expect(query.parse({ q: "Hafen", page: "2" })).toEqual({ q: "Hafen", page: 2, in: "original" });
    expect(query.parse({ q: "die", exact: "1", in: "both" })).toEqual({ q: "die", page: 0, exact: "1", in: "both" });
  });

  it("rejects an empty or too long query and a bad page", () => {
    expect(query.safeParse({ q: "   " }).success).toBe(false);
    expect(query.safeParse({}).success).toBe(false);
    expect(query.safeParse({ q: "a".repeat(SEARCH_QUERY_MAX + 1) }).success).toBe(false);
    expect(query.safeParse({ q: "Hafen", page: "-1" }).success).toBe(false);
    expect(query.safeParse({ q: "Hafen", exact: "true" }).success).toBe(false);
    expect(query.safeParse({ q: "Hafen", in: "subtitles" }).success).toBe(false);
  });

  it("accepts a page of clips", () => {
    const page = {
      query: "Hafen",
      word: { lemma: "Hafen", pos: "noun", gloss: "harbour", gloss_language: "en", status: "learning", forms: ["Hafen"] },
      items: [
        {
          video_id: "0190f3c2-7d1a-7c00-8a00-000000000001",
          youtube_video_id: "4Ja5iJtYOPw",
          video_title: "Ein Tag in Hamburg",
          line_index: 2,
          start_ms: 4000,
          end_ms: 8000,
          text: "Wir fangen am Hafen an.",
          translation: null,
          match: "word",
          marks: [{ start: 14, end: 19 }],
          words: [
            { i: 1, text: "fangen", lemma: "anfangen", matched: false, saved: false },
            { i: 3, text: "Hafen", lemma: "Hafen", matched: true, saved: true },
          ],
          word_i: 3,
        },
      ],
      page: 0,
      page_size: 20,
      total: 1,
    };
    expect(SearchPage.parse(page)).toEqual(page);
    expect(SearchPage.parse({ ...page, word: null }).word).toBeNull();
    expect(SearchPage.safeParse({ ...page, items: [{ ...page.items[0], match: "fuzzy" }] }).success).toBe(false);
  });
});
