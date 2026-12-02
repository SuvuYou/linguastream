import { Logger } from "@nestjs/common";
import type { SearchRepository } from "./search.repository";
import { MARK_END, MARK_START, type SearchRow } from "./search.sql";
import type { DictionaryRepository } from "../dictionary/dictionary.repository";
import type { VocabularyRepository } from "../vocabulary/vocabulary.repository";
import { SearchService, mainLemma } from "./search.service";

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

function setup(rows: SearchRow[], forms: string[] = [], native = "en") {
  const repository = {
    languages: vi.fn(async () => ({ learningLanguage: "de", nativeLanguage: native })),
    lemmasOfForm: vi.fn(async () => forms),
    search: vi.fn(async () => rows),
    savedLemmas: vi.fn(async () => new Map<string, Set<string>>()),
    lemmaForms: vi.fn(async () => [
      { lemma: "gehen", text: "ging", uses: 4 },
      { lemma: "gehen", text: "Geht", uses: 1 },
      { lemma: "gehen", text: "geht.", uses: 2 },
    ]),
  };
  const summary = { word: "gehen", pos: "verb", gender: null, plural: null, flags: [], senseCount: 3, firstGloss: "to go; to walk", firstExample: null };
  const dictionary = {
    entries: vi.fn(async () => new Map([["gehen", [summary]]])),
    glossTranslations: vi.fn(async () => new Map([[JSON.stringify(["gehen", "verb", "to go"]), "йти"]])),
    aiWords: vi.fn(async () => new Map()),
  };
  const vocabulary = { status: vi.fn(async () => "known" as const) };
  return {
    repository,
    dictionary,
    vocabulary,
    service: new SearchService(
      repository as unknown as SearchRepository,
      dictionary as unknown as DictionaryRepository,
      vocabulary as unknown as VocabularyRepository,
    ),
  };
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
      exact: false,
      scope: "original",
      limit: 20,
      offset: 0,
    });
    expect(page.items[0]).toMatchObject({ match: "word", marks: [{ start: 3, end: 7 }] });
    expect(page.word).toEqual({ lemma: "gehen", pos: "verb", gloss: "to go", gloss_language: "en", status: "known", forms: ["ging", "geht"] });
  });

  it("gives the word's meaning in the native language when it is cached, and no word on later pages", async () => {
    const { service, repository, dictionary } = setup([], ["gehen"], "uk");
    expect((await service.search("u1", "ging", 0)).word).toMatchObject({ gloss: "йти", gloss_language: "uk" });
    expect(dictionary.glossTranslations).toHaveBeenCalledWith("de", "uk", [{ word: "gehen", pos: "verb", gloss: "to go" }]);
    repository.lemmaForms.mockClear();
    expect((await service.search("u1", "ging", 1)).word).toBeNull();
    expect(repository.lemmaForms).not.toHaveBeenCalled();
  });

  it("has no word when the library doesn't use any of its lemmas", async () => {
    const { service, repository } = setup([]);
    repository.lemmaForms.mockResolvedValueOnce([]);
    expect((await service.search("u1", "Möwe", 0)).word).toBeNull();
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
    expect(page).toMatchObject({ query: "keine Ahnung", word: null, page: 2, page_size: 20, total: 1 });
    expect(repository.lemmaForms).not.toHaveBeenCalled();
  });

  it("marks the exact words in exact mode and still gives the word", async () => {
    const { service, repository } = setup([row({ kind: 0, text: "Die Katze, die schläft." })], ["der"]);
    const page = await service.search("u1", "die", 0, true);
    expect(repository.search).toHaveBeenCalledWith(expect.objectContaining({ query: "die", exact: true }));
    expect(page.items[0]).toMatchObject({ match: "word", marks: [{ start: 0, end: 3 }, { start: 11, end: 14 }] });
    expect(page.word).toMatchObject({ lemma: "gehen" });
  });

  it("lists the line's savable words, matched first, with the word to save and what is already saved", async () => {
    const { service, repository } = setup(
      [
        row({
          kind: 0,
          text: "Er ging nach Hause, 2 Mal.",
          words: [
            { i: 0, text: "Er", start_ms: 0, lemma: "er", pos: "PRON" },
            { i: 1, text: "ging", start_ms: 0, lemma: "gehen", pos: "VERB" },
            { i: 2, text: "nach", start_ms: 0, lemma: "nach", pos: "ADP" },
            { i: 3, text: "Hause,", start_ms: 0, lemma: "Haus", pos: "NOUN" },
            { i: 4, text: "2", start_ms: 0, lemma: "2", pos: "NUM" },
            { i: 5, text: "Mal.", start_ms: 0, lemma: "Mal", pos: "NOUN" },
          ],
        }),
      ],
      ["gehen"],
    );
    repository.savedLemmas.mockResolvedValueOnce(new Map([["l1", new Set(["Haus"])]]));
    const [clip] = (await service.search("u1", "ging", 0)).items;
    expect(repository.savedLemmas).toHaveBeenCalledWith("u1", ["l1"]);
    expect(clip!.word_i).toBe(1);
    expect(clip!.words.map((w) => [w.i, w.text, w.matched, w.saved])).toEqual([
      [1, "ging", true, false],
      [0, "Er", false, false],
      [2, "nach", false, false],
      [3, "Hause", false, true],
      [5, "Mal", false, false],
    ]);
  });

  it("has no word to save on phrase and translation matches", async () => {
    const words = [
      { i: 0, text: "keine", start_ms: 0, lemma: "kein", pos: "DET" },
      { i: 1, text: "Ahnung.", start_ms: 0, lemma: "Ahnung", pos: "NOUN" },
    ];
    const { service } = setup([
      row({ kind: 1, text: "keine Ahnung.", words, headline: `keine ${MARK_START}Ahnung${MARK_END}.` }),
      row({ kind: 3, text: "keine Ahnung.", words, translationHeadline: `${MARK_START}no${MARK_END} idea` }),
    ]);
    const [phrase, translation] = (await service.search("u1", "Ahnung haben", 0)).items;
    expect([phrase!.word_i, phrase!.words.map((w) => [w.text, w.matched])]).toEqual([null, [["Ahnung", true], ["keine", false]]]);
    expect([translation!.word_i, translation!.words.map((w) => w.matched)]).toEqual([null, [false, false]]);
  });

  it("skips the lemmas and the word for a translation search, and marks exact translation matches", async () => {
    const { service, repository } = setup([row({ kind: 3, translation: "I had no idea, no idea." })], ["gehen"]);
    const page = await service.search("u1", "idea", 0, true, "translation");
    expect(repository.lemmasOfForm).not.toHaveBeenCalled();
    expect(repository.search).toHaveBeenCalledWith(expect.objectContaining({ lemmas: null, exact: true, scope: "translation" }));
    expect(page.word).toBeNull();
    expect(page.items[0]).toMatchObject({ match: "translation", marks: [{ start: 9, end: 13 }, { start: 18, end: 22 }] });
  });

  it("answers an empty page with a total of 0", async () => {
    const { service, repository } = setup([]);
    repository.lemmaForms.mockResolvedValueOnce([]);
    expect(await service.search("u1", "Möwe", 0)).toEqual({ query: "Möwe", word: null, items: [], page: 0, page_size: 20, total: 0 });
  });
});

describe("mainLemma", () => {
  it("picks the lemma used most and its forms without punctuation, case-merged, most used first", () => {
    expect(
      mainLemma([
        { lemma: "weisen", text: "weiß", uses: 1 },
        { lemma: "wissen", text: "weiß", uses: 4 },
        { lemma: "wissen", text: "Weiß,", uses: 1 },
        { lemma: "wissen", text: "wusste", uses: 2 },
      ]),
    ).toEqual({ lemma: "wissen", forms: ["weiß", "wusste"] });
    expect(mainLemma([])).toBeNull();
  });
});
