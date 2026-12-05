import type { DictionaryRepository } from "../dictionary/dictionary.repository";
import type { NotebookRepository, NotebookWordRow } from "./notebook.repository";
import { NotebookService } from "./notebook.service";

const id = (n: number) => `0190f3c2-7d1a-7c00-8a00-${String(n).padStart(12, "0")}`;

const row = (n: number, lemma: string, ownTranslation: string | null = null): NotebookWordRow => ({
  id: id(n),
  language: "de",
  lemma,
  status: "learning",
  addedAt: new Date("2026-11-20T10:00:00Z"),
  ownTranslation,
  _count: { connections: 1 },
  connections: [
    {
      id: id(100 + n),
      videoId: id(200),
      youtubeVideoId: "yt",
      videoTitle: "Ein Tag",
      startMs: 1000,
      sentence: `Das ist ${lemma}.`,
      line: { words: [{ i: 0, text: "Das", start_ms: 0, lemma: "der" }, { i: 1, text: "ist", start_ms: 0, lemma: "sein" }, { i: 2, text: `${lemma}.`, start_ms: 0, lemma }] },
    },
  ],
  decks: [],
});

const summary = (word: string, gloss: string | null) => ({
  word,
  pos: "noun",
  gender: null,
  plural: null,
  flags: [],
  senseCount: 1,
  firstGloss: gloss,
  firstExample: null,
});

function setup(native: string) {
  const words = [row(1, "Eigen", "my own"), row(2, "Hafen"), row(3, "Tisch"), row(4, "Bude"), row(5, "Nichts")];
  const repository = {
    languages: vi.fn(async () => ({ learningLanguage: "de", nativeLanguage: native })),
    page: vi.fn(async () => words.map((w, k) => ({ id: w.id, rank: k === 0 ? null : k * 100, total: words.length }))),
    counts: vi.fn(async () => new Map([["learning", 5]])),
    words: vi.fn(async () => [...words].reverse()),
    vocabularyTotal: vi.fn(async () => 5),
    video: vi.fn(async () => null),
    lists: vi.fn(async () => []),
  };
  const dictionary = {
    entries: vi.fn(async () =>
      new Map([
        ["eigen", [summary("Eigen", "own")]],
        ["hafen", [summary("Hafen", "harbour; port")]],
        ["tisch", [summary("Tisch", "table (furniture)")]],
      ]),
    ),
    glossTranslations: vi.fn(async () => new Map([[JSON.stringify(["Hafen", "noun", "harbour"]), "гавань"]])),
    aiWords: vi.fn(async () => new Map([["Bude", { pos: "noun", gender: null, gloss: "будка", parts: [] }]])),
  };
  return {
    repository,
    dictionary,
    service: new NotebookService(repository as unknown as NotebookRepository, dictionary as unknown as DictionaryRepository),
  };
}

describe("NotebookService", () => {
  it("keeps the page order and picks the meaning: own, cached native, English, cached AI", async () => {
    const { service, dictionary } = setup("uk");
    const page = await service.list("u1", { sort: "frequent", page: 0 });
    expect(page.items.map((i) => [i.lemma, i.gloss, i.gloss_language, i.gloss_own, i.rank])).toEqual([
      ["Eigen", "my own", "uk", true, null],
      ["Hafen", "гавань", "uk", false, 100],
      ["Tisch", "table", "en", false, 200],
      ["Bude", "будка", "uk", false, 300],
      ["Nichts", null, null, false, 400],
    ]);
    expect(dictionary.aiWords).toHaveBeenCalledWith("de", "uk", ["Bude", "Nichts"]);
    expect(page.items[1]!.latest!.marks).toEqual([{ start: 8, end: 13 }]);
    expect(page.counts).toEqual({ all: 5, unknown: 0, learning: 5, known: 0, ignored: 0 });
  });

  it("passes the grammar filters to the page and the counts", async () => {
    const { service, repository } = setup("uk");
    await service.list("u1", { sort: "newest", page: 0, pos: "noun", gender: "f" });
    expect(repository.page).toHaveBeenCalledWith(expect.objectContaining({ pos: "noun", gender: "f", verb: undefined }));
    expect(repository.counts).toHaveBeenCalledWith(expect.objectContaining({ pos: "noun", gender: "f" }));
  });

  it("skips gloss translations for English speakers", async () => {
    const { service, dictionary } = setup("en");
    const page = await service.list("u1", { sort: "newest", page: 0 });
    expect(dictionary.glossTranslations).not.toHaveBeenCalled();
    expect(page.items[1]).toMatchObject({ gloss: "harbour", gloss_language: "en" });
  });
});
