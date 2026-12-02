import { db } from "@linguastream/db";
import { SearchRepository } from "./search.repository";
import { MARK_END, MARK_START } from "./search.sql";

const repo = new SearchRepository();

let n = 0;
async function user(nativeLanguage = "en") {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `learner-${n}@example.com`, nativeLanguage, learningLanguage: "de" },
  });
}

async function video(userId: string, title: string, createdAt: Date) {
  n++;
  return db.video.create({ data: { userId, youtubeVideoId: `yt-${n}`, title, language: "de", createdAt } });
}

async function track(videoId: string, lines: { text: string; lemmas: string[]; translation?: string; words?: object[] }[], status: "ready" | "failed" = "ready", createdAt = new Date()) {
  n++;
  const t = await db.track.create({
    data: {
      videoId,
      youtubeTrackId: "a.de",
      language: "de",
      isAutoCaptions: true,
      rawJson3: new Uint8Array([1]),
      contentHash: `hash-${n}`,
      processingVersion: 1,
      status,
      createdAt,
    },
  });
  const translation = await db.trackTranslation.create({ data: { trackId: t.id, language: "en", status: "ready" } });
  for (const [index, line] of lines.entries()) {
    const created = await db.line.create({
      data: { trackId: t.id, index, startMs: index * 1000, endMs: index * 1000 + 900, text: line.text, rawText: line.text, words: line.words ?? [], lemmas: line.lemmas },
    });
    if (line.translation)
      await db.lineTranslation.create({ data: { translationId: translation.id, lineId: created.id, text: line.translation } });
  }
  return t;
}

const search = (
  userId: string,
  query: string,
  lemmas: string[] | null = null,
  offset = 0,
  limit = 20,
  exact = false,
  scope: "original" | "translation" | "both" = "both",
) => repo.search({ userId, query, lemmas, exact, scope, limit, offset });

const exact = (userId: string, query: string, scope: "original" | "translation" | "both" = "original") =>
  search(userId, query, null, 0, 20, true, scope);

describe("SearchRepository (Postgres)", () => {
  it("finds a word through the lemma arrays in the newest ready track, newest video first", async () => {
    const u = await user();
    const old = await video(u.id, "Alt", new Date("2026-11-01"));
    const recent = await video(u.id, "Neu", new Date("2026-11-20"));
    await track(old.id, [{ text: "Er ging nach Hause.", lemmas: ["er", "gehen", "nach", "Haus"] }], "ready", new Date("2026-11-01"));
    await track(old.id, [{ text: "Er ging weg.", lemmas: ["er", "gehen", "weg"] }], "ready", new Date("2026-11-02"));
    await track(recent.id, [{ text: "Wir gehen.", lemmas: ["wir", "gehen"] }, { text: "Nein.", lemmas: ["nein"] }]);
    await track(recent.id, [{ text: "Kaputt geht.", lemmas: ["gehen"] }], "failed", new Date("2030-01-01"));

    const rows = await search(u.id, "ging", ["ging", "gehen"]);
    expect(rows.map((r) => [r.videoTitle, r.text, r.kind, r.total])).toEqual([
      ["Neu", "Wir gehen.", 0, 2],
      ["Alt", "Er ging weg.", 0, 2],
    ]);
  });

  it("puts phrase matches before all-word matches, then translation matches, with headlines", async () => {
    const u = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [
      { text: "Ahnung hatte ich keine.", lemmas: [] },
      { text: "Ich hatte keine Ahnung.", lemmas: [] },
      { text: "Gar nichts.", lemmas: [], translation: "I had no idea at all." },
      { text: "Etwas anderes.", lemmas: [], translation: "Something else." },
    ]);

    const phrase = await search(u.id, "keine Ahnung");
    expect(phrase.map((r) => [r.text, r.kind])).toEqual([
      ["Ich hatte keine Ahnung.", 1],
      ["Ahnung hatte ich keine.", 2],
    ]);
    expect(phrase[0]!.headline).toBe(`Ich hatte ${MARK_START}keine${MARK_END} ${MARK_START}Ahnung${MARK_END}.`);

    const english = await search(u.id, "no idea");
    expect(english.map((r) => [r.text, r.kind, r.translation])).toEqual([["Gar nichts.", 3, "I had no idea at all."]]);
    expect(english[0]!.translationHeadline).toBe(`I had ${MARK_START}no${MARK_END} ${MARK_START}idea${MARK_END} at all.`);
  });

  it("matches inflected forms in phrases through German stemming", async () => {
    const u = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [{ text: "Die Häfen der Städte.", lemmas: [] }, { text: "Der Hafen der Stadt.", lemmas: [] }]);
    expect((await search(u.id, "Hafen Stadt")).map((r) => [r.text, r.kind]).sort()).toEqual([
      ["Der Hafen der Stadt.", 2],
      ["Die Häfen der Städte.", 2],
    ]);
    expect((await search(u.id, "Hafen der Stadt")).map((r) => [r.text, r.kind]).sort()).toEqual([
      ["Der Hafen der Stadt.", 1],
      ["Die Häfen der Städte.", 1],
    ]);
  });

  it("never returns another user's lines and pages with a total", async () => {
    const u = await user();
    const other = await user();
    const mine = await video(u.id, "Mein", new Date());
    const theirs = await video(other.id, "Fremd", new Date());
    await track(mine.id, [1, 2, 3].map((k) => ({ text: `Hafen ${k}.`, lemmas: ["Hafen"] })));
    await track(theirs.id, [{ text: "Hafen fremd.", lemmas: ["Hafen"] }]);

    const second = await search(u.id, "Hafen", ["Hafen"], 2, 2);
    expect(second.map((r) => [r.text, r.total])).toEqual([["Hafen 3.", 3]]);
    expect((await search(other.id, "Hafen", ["Hafen"])).map((r) => r.videoTitle)).toEqual(["Fremd"]);
  });

  it("matches the exact form in exact mode, any case, whole words, German only", async () => {
    const u = await user();
    const other = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [
      { text: "Die Katze schläft.", lemmas: ["der", "Katze", "schlafen"] },
      { text: "Der Hund und das Pferd.", lemmas: ["der", "Hund", "und", "Pferd"] },
      { text: "Diese Katze nicht.", lemmas: ["dieser", "Katze", "nicht"] },
      { text: "Ich sehe die große Katze.", lemmas: [] },
      { text: "Gar nichts.", lemmas: [], translation: "die" },
      { text: "Süße Grüße.", lemmas: [] },
    ]);
    const theirs = await video(other.id, "Fremd", new Date());
    await track(theirs.id, [{ text: "Die Maus.", lemmas: [] }]);

    expect((await exact(u.id, "die")).map((r) => [r.text, r.kind]).sort()).toEqual([
      ["Die Katze schläft.", 0],
      ["Ich sehe die große Katze.", 0],
    ]);
    expect((await exact(u.id, "die Katze")).map((r) => [r.text, r.kind])).toEqual([["Die Katze schläft.", 1]]);
    expect((await exact(u.id, "grüße")).map((r) => r.text)).toEqual(["Süße Grüße."]);
    expect((await exact(u.id, "Grüß")).map((r) => r.text)).toEqual([]);
  });

  it("searches only the original, only the translation, or both with German first", async () => {
    const u = await user();
    const other = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [
      { text: "Wir gehen zum Hafen.", lemmas: ["wir", "gehen", "zu", "Hafen"], translation: "We go to the port." },
      { text: "Gar nichts.", lemmas: [], translation: "The Hafen is nice." },
      { text: "Etwas anderes.", lemmas: [], translation: "Something else." },
    ]);
    const theirs = await video(other.id, "Fremd", new Date());
    await track(theirs.id, [{ text: "Fremd.", lemmas: [], translation: "The Hafen far away." }]);

    const kinds = async (scope: "original" | "translation" | "both") =>
      (await search(u.id, "Hafen", ["Hafen"], 0, 20, false, scope)).map((r) => [r.text, r.kind]);
    expect(await kinds("original")).toEqual([["Wir gehen zum Hafen.", 0]]);
    expect(await kinds("translation")).toEqual([["Gar nichts.", 3]]);
    expect(await kinds("both")).toEqual([
      ["Wir gehen zum Hafen.", 0],
      ["Gar nichts.", 3],
    ]);
  });

  it("matches the typed words exactly in the translation: whole words, any case, in order, punctuation between allowed", async () => {
    const u = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [
      { text: "Eins.", lemmas: [], translation: "I had no idea." },
      { text: "Zwei.", lemmas: [], translation: "No, idea is wrong." },
      { text: "Drei.", lemmas: [], translation: "Ideas, no." },
      { text: "Vier.", lemmas: [], translation: "NO IDEA at all." },
    ]);
    expect((await exact(u.id, "no idea", "translation")).map((r) => [r.text, r.kind]).sort()).toEqual([
      ["Eins.", 3],
      ["Vier.", 3],
      ["Zwei.", 3],
    ]);
    expect(await exact(u.id, "no idea", "original")).toEqual([]);
  });

  it("finds the lemmas the user saved from given lines, never another user's", async () => {
    const u = await user();
    const other = await user();
    const v = await video(u.id, "Ein Tag", new Date());
    await track(v.id, [{ text: "Der Hafen.", lemmas: ["Hafen"] }, { text: "Die Stadt.", lemmas: ["Stadt"] }]);
    const [first, second] = await db.line.findMany({ where: { track: { videoId: v.id } }, orderBy: { index: "asc" } });
    const connect = async (userId: string, lemma: string, lineId: string) => {
      const word = await db.vocabularyWord.create({ data: { userId, language: "de", lemma, status: "learning", statusSource: "save" } });
      await db.connection.create({
        data: { wordId: word.id, lineId, youtubeVideoId: "yt", videoTitle: "Ein Tag", startMs: 0, endMs: 900, sentence: "Der Hafen." },
      });
    };
    await connect(u.id, "Hafen", first!.id);
    await connect(other.id, "Stadt", second!.id);

    const saved = await repo.savedLemmas(u.id, [first!.id, second!.id]);
    expect([...saved].map(([line, lemmas]) => [line, [...lemmas]])).toEqual([[first!.id, ["Hafen"]]]);
    expect((await repo.savedLemmas(u.id, [])).size).toBe(0);
  });

  it("finds the lemmas a form belongs to in the dictionary", async () => {
    await db.dictionaryForm.createMany({
      data: [
        { language: "de", form: "ging", formLower: "ging", lemma: "gehen", pos: "verb" },
        { language: "de", form: "Ging", formLower: "ging", lemma: "gehen", pos: "verb" },
        { language: "fr", form: "ging", formLower: "ging", lemma: "x", pos: "verb" },
      ],
    });
    expect(await repo.lemmasOfForm("de", "Ging")).toEqual(["gehen"]);
    const u = await user();
    expect(await repo.languages(u.id)).toEqual({ learningLanguage: "de", nativeLanguage: "en" });
  });

  it("counts the forms the user's lines use for some lemmas, without particles or other users", async () => {
    const u = await user();
    const other = await user();
    const mine = await video(u.id, "Mein", new Date());
    const theirs = await video(other.id, "Fremd", new Date());
    const w = (i: number, text: string, lemma: string, extra = {}) => ({ i, text, start_ms: 0, lemma, pos: "VERB", ...extra });
    await track(mine.id, [
      { text: "Er ging.", lemmas: ["gehen"], words: [w(0, "Er", "er"), w(1, "ging.", "gehen")] },
      { text: "Sie ging los.", lemmas: ["losgehen"], words: [w(0, "Sie", "sie"), w(1, "ging", "losgehen"), w(2, "los.", "losgehen", { particle_of: 1 })] },
      { text: "Wir gehen.", lemmas: ["gehen"], words: [w(0, "Wir", "wir"), w(1, "gehen.", "gehen")] },
    ]);
    await track(theirs.id, [{ text: "Ging.", lemmas: ["gehen"], words: [w(0, "Ging.", "gehen")] }]);
    const rows = await repo.lemmaForms(u.id, ["gehen", "losgehen"]);
    expect(rows.sort((a, b) => a.text.localeCompare(b.text))).toEqual([
      { lemma: "gehen", text: "gehen.", uses: 1 },
      { lemma: "losgehen", text: "ging", uses: 1 },
      { lemma: "gehen", text: "ging.", uses: 1 },
    ]);
  });
});
