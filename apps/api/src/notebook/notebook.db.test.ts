import { db } from "@linguastream/db";
import { DictionaryRepository } from "../dictionary/dictionary.repository";
import { NotebookRepository } from "./notebook.repository";
import { NotebookService, type NotebookQuery } from "./notebook.service";

const service = new NotebookService(new NotebookRepository(), new DictionaryRepository());

let n = 0;
async function user(learningLanguage = "de") {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `l${n}@example.com`, nativeLanguage: "en", learningLanguage },
  });
}

async function word(
  userId: string,
  lemma: string,
  over: {
    status?: "unknown" | "learning" | "known" | "ignored";
    savedAt?: Date | null;
    addedAt?: Date | null;
    statusSource?: "manual" | "placement" | "save";
    ownTranslation?: string;
    note?: string;
    language?: string;
  } = {},
) {
  return db.vocabularyWord.create({
    data: {
      userId,
      language: over.language ?? "de",
      lemma,
      status: over.status ?? "learning",
      statusSource: over.statusSource ?? "save",
      savedAt: over.savedAt === undefined ? new Date("2026-11-20T10:00:00Z") : over.savedAt,
      addedAt:
        over.addedAt !== undefined
          ? over.addedAt
          : over.savedAt === undefined
            ? new Date("2026-11-20T10:00:00Z")
            : over.savedAt,
      ownTranslation: over.ownTranslation ?? null,
      note: over.note ?? null,
    },
  });
}

async function video(userId: string, title = "Ein Tag") {
  n++;
  return db.video.create({ data: { userId, youtubeVideoId: `yt-${n}`, title, language: "de" } });
}

async function connect(wordId: string, videoId: string | null, sentence: string, createdAt = new Date()) {
  return db.connection.create({
    data: { wordId, videoId, youtubeVideoId: "yt", videoTitle: "Ein Tag", startMs: 17000, endMs: 18000, sentence, createdAt },
  });
}

const q = (over: Partial<NotebookQuery> = {}): NotebookQuery => ({ sort: "newest", page: 0, ...over });
const lemmas = async (userId: string, over: Partial<NotebookQuery> = {}) =>
  (await service.list(userId, q(over))).items.map((i) => i.lemma);

describe("NotebookService (Postgres)", () => {
  it("lists the user's words they saved or set a status for, in the learning language, newest first", async () => {
    const u = await user();
    const other = await user();
    await word(u.id, "Hafen", { savedAt: new Date("2026-11-01") });
    await word(u.id, "unbedingt", { savedAt: new Date("2026-11-25") });
    await word(u.id, "essen", { status: "known", statusSource: "manual", savedAt: null, addedAt: new Date("2026-11-10") });
    await word(u.id, "Haus", { status: "known", statusSource: "placement", savedAt: null, addedAt: null });
    await word(u.id, "harbour", { language: "en" });
    await word(other.id, "Katze");
    expect(await lemmas(u.id)).toEqual(["unbedingt", "essen", "Hafen"]);
    expect(await lemmas(other.id)).toEqual(["Katze"]);
    const page = await service.list(u.id, q());
    expect([page.vocabulary_total, page.items.find((i) => i.lemma === "essen")!.latest]).toEqual([3, null]);
  });

  it("filters by whether a word has a connection and echoes the filtered video", async () => {
    const u = await user();
    const v = await db.video.create({ data: { userId: u.id, youtubeVideoId: "yt-echo", title: "Echo", channelName: "Kanal", language: "de" } });
    const hafen = await word(u.id, "Hafen");
    await word(u.id, "essen", { statusSource: "manual", savedAt: null, addedAt: new Date("2026-11-21") });
    await connect(hafen.id, v.id, "Am Hafen.");
    expect(await lemmas(u.id, { saved: "yes" })).toEqual(["Hafen"]);
    expect(await lemmas(u.id, { saved: "no" })).toEqual(["essen"]);
    const page = await service.list(u.id, q({ video: v.id }));
    expect(page.video).toEqual({ id: v.id, title: "Echo", youtube_video_id: "yt-echo", channel_name: "Kanal" });
    const other = await user();
    expect((await service.list(other.id, q({ video: v.id }))).video).toBeNull();
  });

  it("filters by status, video, list, text and dates, and counts statuses without the status filter", async () => {
    const u = await user();
    const v = await video(u.id);
    const otherVideo = await video(u.id, "Kochen");
    const hafen = await word(u.id, "Hafen", { savedAt: new Date("2026-11-01T08:00:00Z"), ownTranslation: "port" });
    const ruhig = await word(u.id, "ruhig", { status: "known", savedAt: new Date("2026-11-10T23:00:00Z"), note: "Quiet 100%" });
    const morgen = await word(u.id, "Morgen", { status: "unknown", savedAt: new Date("2026-11-30T12:00:00Z") });
    await connect(hafen.id, v.id, "Am Hafen.");
    await connect(ruhig.id, otherVideo.id, "Ruhig.");
    const list = await db.deck.create({ data: { userId: u.id, name: "Hamburg" } });
    await db.deckWord.createMany({ data: [{ deckId: list.id, wordId: hafen.id }, { deckId: list.id, wordId: morgen.id }] });

    expect(await lemmas(u.id, { status: "known" })).toEqual(["ruhig"]);
    expect(await lemmas(u.id, { video: v.id })).toEqual(["Hafen"]);
    expect(await lemmas(u.id, { list: list.id })).toEqual(["Morgen", "Hafen"]);
    expect(await lemmas(u.id, { q: "POR" })).toEqual(["Hafen"]);
    expect(await lemmas(u.id, { q: "100%" })).toEqual(["ruhig"]);
    expect(await lemmas(u.id, { q: "_" })).toEqual([]);
    expect(await lemmas(u.id, { q: "mor" })).toEqual(["Morgen"]);
    expect(await lemmas(u.id, { from: "2026-11-10", to: "2026-11-10" })).toEqual(["ruhig"]);
    expect(await lemmas(u.id, { from: "2026-11-02" })).toEqual(["Morgen", "ruhig"]);
    expect(await lemmas(u.id, { to: "2026-11-01" })).toEqual(["Hafen"]);

    const page = await service.list(u.id, q({ status: "known", list: list.id }));
    expect(page.items).toEqual([]);
    expect(page.counts).toEqual({ all: 2, unknown: 1, learning: 1, known: 0, ignored: 0 });
    expect(page.vocabulary_total).toBe(3);
    expect(page.lists).toEqual([{ id: list.id, name: "Hamburg", icon: null, color: null, count: 2 }]);
  });

  it("sorts by frequency rank with unranked words last, and A–Z ignoring case", async () => {
    const u = await user();
    for (const lemma of ["Zug", "aber", "Hafen", "ähnlich"]) await word(u.id, lemma);
    await db.lemmaFrequency.createMany({
      data: [
        { language: "de", word: "aber", count: 1000n, rank: 50 },
        { language: "de", word: "Zug", count: 100n, rank: 900 },
      ],
      skipDuplicates: true,
    });
    expect(await lemmas(u.id, { sort: "frequent" })).toEqual(["aber", "Zug", "ähnlich", "Hafen"]);
    expect(await lemmas(u.id, { sort: "az" })).toEqual(["aber", "ähnlich", "Hafen", "Zug"]);
    const ranked = (await service.list(u.id, q({ sort: "frequent" }))).items.map((i) => [i.lemma, i.rank]);
    expect(ranked[0]).toEqual(["aber", 50]);
    expect(ranked[3]![1]).toBeNull();
  });

  it("pages by 25 and shows the newest connection, its count, the lists and the own translation", async () => {
    const u = await user();
    for (let k = 0; k < 26; k++) await word(u.id, `W${String(k).padStart(2, "0")}`, { savedAt: new Date(2026, 0, k + 1) });
    const first = await service.list(u.id, q());
    expect([first.items.length, first.total, first.items[0]!.lemma]).toEqual([25, 26, "W25"]);
    expect((await service.list(u.id, q({ page: 1 }))).items.map((i) => i.lemma)).toEqual(["W00"]);

    const v = await video(u.id);
    const w = await word(u.id, "Zukunft", { savedAt: new Date("2030-01-01"), ownTranslation: "future" });
    await connect(w.id, v.id, "Alte Zukunft.", new Date("2026-11-01"));
    const newest = await connect(w.id, null, "Die Zukunft ist hier.", new Date("2026-11-05"));
    const list = await db.deck.create({ data: { userId: u.id, name: "Zeit", icon: "Z", color: "#fff" } });
    await db.deckWord.create({ data: { deckId: list.id, wordId: w.id } });
    const [item] = (await service.list(u.id, q())).items;
    expect(item).toMatchObject({
      lemma: "Zukunft",
      gloss: "future",
      gloss_own: true,
      connections: 2,
      added_at: "2030-01-01T00:00:00.000Z",
      latest: { id: newest.id, video_id: null, sentence: "Die Zukunft ist hier.", marks: [] },
      lists: [{ id: list.id, name: "Zeit", icon: "Z", color: "#fff" }],
    });
  });

  it("never counts another user's lists or connections", async () => {
    const u = await user();
    const other = await user();
    const mine = await word(u.id, "Hafen");
    const theirVideo = await video(other.id);
    const theirList = await db.deck.create({ data: { userId: other.id, name: "Fremd" } });
    await db.deckWord.create({ data: { deckId: theirList.id, wordId: mine.id } });
    expect(await lemmas(u.id, { list: theirList.id })).toEqual([]);
    expect(await lemmas(u.id, { video: theirVideo.id })).toEqual([]);
    expect((await service.list(u.id, q())).lists).toEqual([]);
  });
  it("filters by grammar on one dictionary entry with the word's own capitals, or on the AI entry of a word the dictionary lacks", async () => {
    const u = await user();
    const entry = (word: string, pos: string, extra: { gender?: string; flags?: string[] } = {}) =>
      db.dictionaryEntry.create({
        data: { language: "de", word, wordLower: word.toLowerCase(), pos, senses: [{ gloss: word }], senseCount: 1, ...extra },
      });
    await entry("Hafen", "noun", { gender: "m" });
    await entry("Brücke", "noun", { gender: "f" });
    await entry("anfangen", "verb", { flags: ["separable"] });
    await entry("laufen", "verb", { flags: ["aux-sein"] });
    await entry("ruhig", "adj");
    await entry("Essen", "noun", { gender: "n" });
    await entry("essen", "verb");
    await entry("Sein", "noun", { gender: "n" });
    await entry("sein", "verb", { flags: ["aux-sein"] });
    await entry("Nachhinein", "noun", { gender: "n" });
    await entry("Gute", "noun", { gender: "n" });
    await entry("aber", "conj");
    await db.aiWordEntry.create({ data: { language: "de", lemma: "Fischbrötchen", targetLanguage: "en", pos: "noun", gender: "n" } });
    for (const lemma of ["Hafen", "Brücke", "anfangen", "laufen", "ruhig", "essen", "sein", "nachhinein", "gute", "aber", "Fischbrötchen"])
      await word(u.id, lemma, { status: lemma === "Brücke" ? "known" : "learning" });
    const other = await user();
    await word(other.id, "Brücke");

    const lemmas = async (over: Partial<NotebookQuery>) =>
      (await service.list(u.id, q({ sort: "az", ...over }))).items.map((item) => item.lemma);

    expect(await lemmas({ pos: "noun" })).toEqual(["Brücke", "Fischbrötchen", "Hafen"]);
    expect(await lemmas({ pos: "noun", gender: "n" })).toEqual(["Fischbrötchen"]);
    expect(await lemmas({ pos: "verb", gender: "n" })).toEqual([]);
    expect(await lemmas({ pos: "verb" })).toEqual(["anfangen", "essen", "laufen", "sein"]);
    expect(await lemmas({ verb: "separable" })).toEqual(["anfangen"]);
    expect(await lemmas({ verb: "sein" })).toEqual(["laufen", "sein"]);
    expect(await lemmas({ pos: "adj" })).toEqual(["ruhig"]);
    expect(await lemmas({ pos: "other" })).toEqual(["aber"]);

    const page = await service.list(u.id, q({ pos: "noun", gender: "f" }));
    expect(page.total).toBe(1);
    expect(page.counts).toMatchObject({ all: 1, known: 1, learning: 0 });
  });
});
