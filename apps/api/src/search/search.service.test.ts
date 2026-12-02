import { Logger } from "@nestjs/common";
import type { SearchRepository } from "./search.repository";
import { MARK_END, MARK_START, type SearchRow } from "./search.sql";
import { SearchService } from "./search.service";

const row = (over: Partial<SearchRow>): SearchRow => ({
  lineId: "l1",
  videoId: "0190f3c2-7d1a-7c00-8a00-000000000001",
  youtubeVideoId: "yt",
  videoTitle: "Ein Tag",
  lineIndex: 3,
  startMs: 1000,
  endMs: 2000,
  text: "Ich hatte keine Ahnung.",
  words: [],
  translation: "I had no idea.",
  kind: 1,
  headline: null,
  translationHeadline: null,
  total: 1,
  ...over,
});

function setup(rows: SearchRow[], forms: string[] = []) {
  const repository = {
    learningLanguage: vi.fn(async () => "de"),
    lemmasOfForm: vi.fn(async () => forms),
    search: vi.fn(async () => rows),
  };
  return { repository, service: new SearchService(repository as unknown as SearchRepository) };
}

describe("SearchService", () => {
  beforeEach(() => vi.spyOn(Logger.prototype, "debug").mockImplementation(() => {}));

  it("searches one word through its lemmas: itself, its case forms and the dictionary's lemmas", async () => {
    const { service, repository } = setup(
      [
        row({
          kind: 0,
          text: "Er ging nach Hause.",
          words: [
            { i: 0, text: "Er", start_ms: 0, lemma: "er", pos: "PRON" },
            { i: 1, text: "ging", start_ms: 0, lemma: "gehen", pos: "VERB" },
          ],
        }),
      ],
      ["gehen"],
    );
    const page = await service.search("u1", "ging", 0);
    expect(repository.lemmasOfForm).toHaveBeenCalledWith("de", "ging");
    expect(repository.search).toHaveBeenCalledWith({
      userId: "u1",
      query: "ging",
      lemmas: ["ging", "Ging", "gehen"],
      limit: 20,
      offset: 0,
    });
    expect(page.items[0]).toMatchObject({ match: "word", marks: [{ start: 3, end: 7 }] });
  });

  it("sends phrases to full-text search and takes the marks from the headline, for translations from theirs", async () => {
    const { service, repository } = setup([
      row({ kind: 1, headline: `Ich hatte ${MARK_START}keine${MARK_END} ${MARK_START}Ahnung${MARK_END}.` }),
      row({ kind: 3, translationHeadline: `I had ${MARK_START}no${MARK_END} ${MARK_START}idea${MARK_END}.`, total: 2 }),
    ]);
    const page = await service.search("u1", "keine Ahnung", 2);
    expect(repository.lemmasOfForm).not.toHaveBeenCalled();
    expect(repository.search).toHaveBeenCalledWith(expect.objectContaining({ lemmas: null, offset: 40 }));
    expect(page.items.map((i) => [i.match, i.marks])).toEqual([
      ["phrase", [{ start: 10, end: 15 }, { start: 16, end: 22 }]],
      ["translation", [{ start: 6, end: 8 }, { start: 9, end: 13 }]],
    ]);
    expect(page).toMatchObject({ query: "keine Ahnung", page: 2, page_size: 20, total: 1 });
  });

  it("answers an empty page with a total of 0", async () => {
    const { service } = setup([]);
    expect(await service.search("u1", "Möwe", 0)).toEqual({ query: "Möwe", items: [], page: 0, page_size: 20, total: 0 });
  });
});
