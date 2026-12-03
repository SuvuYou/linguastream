import { db } from "@linguastream/db";
import { WordConnectionsRepository } from "./word-connections.repository";
import { WordConnectionsService } from "./word-connections.service";

const service = new WordConnectionsService(new WordConnectionsRepository());

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `learner-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

async function video(userId: string, title: string, createdAt: Date) {
  n++;
  return db.video.create({ data: { userId, youtubeVideoId: `yt-${n}`, title, channelName: "Kanal", language: "de", createdAt } });
}

async function line(videoId: string, text: string) {
  n++;
  const track = await db.track.create({
    data: { videoId, youtubeTrackId: "a.de", language: "de", isAutoCaptions: true, rawJson3: new Uint8Array([1]), contentHash: `h-${n}`, processingVersion: 1, status: "ready" },
  });
  const words = text.split(" ").map((t, i) => {
    const core = t.replace(/[^\p{L}]/gu, "");
    return { i, text: t, start_ms: 0, pos: "ADV", lemma: core.toLowerCase() === "unbedingt" ? "unbedingt" : core.toLowerCase() };
  });
  return db.line.create({ data: { trackId: track.id, index: 0, startMs: 0, endMs: 900, text, rawText: text, words, lemmas: words.map((w) => w.lemma) } });
}

async function word(userId: string, lemma = "unbedingt") {
  return db.vocabularyWord.create({ data: { userId, language: "de", lemma, status: "learning", statusSource: "save", savedAt: new Date(), addedAt: new Date() } });
}

async function connect(wordId: string, place: { videoId: string | null; lineId?: string; startMs: number; sentence: string }, meaning?: object) {
  return db.connection.create({
    data: { wordId, youtubeVideoId: "yt", videoTitle: "Alt", endMs: place.startMs + 900, translation: "переклад", ...place, ...(meaning ? { meaning } : {}) },
  });
}

const pick = { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely", source: "ai" };

describe("WordConnectionsService (Postgres)", () => {
  it("lists only the word's connections by video, newest video first, deleted videos last", async () => {
    const u = await user();
    const old = await video(u.id, "Kochen", new Date("2026-11-01"));
    const recent = await video(u.id, "Hamburg", new Date("2026-11-20"));
    const l = await line(old.id, "Das musst du unbedingt probieren.");
    await line(recent.id, "Unbedingt warm essen.");
    const w = await word(u.id);
    const a = await connect(w.id, { videoId: old.id, lineId: l.id, startMs: 5000, sentence: l.text }, pick);
    await connect(w.id, { videoId: old.id, startMs: 1000, sentence: "Nicht unbedingt." });
    await connect(w.id, { videoId: null, startMs: 7000, sentence: "Aus einem gelöschten Video." });

    const page = (await service.connections(u.id, w.id, 0))!;
    expect([page.total, page.video_total]).toEqual([3, 2]);
    expect(page.videos.map((v) => [v.title, v.removed, v.connections.map((c) => c.sentence)])).toEqual([
      ["Kochen", false, ["Nicht unbedingt.", "Das musst du unbedingt probieren."]],
      ["Removed videos", true, ["Aus einem gelöschten Video."]],
    ]);
    expect(page.videos[0]!.connections[1]).toEqual({
      id: a.id,
      start_ms: 5000,
      end_ms: 5900,
      sentence: "Das musst du unbedingt probieren.",
      translation: "переклад",
      marks: [{ start: 13, end: 22 }],
      meaning: { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely" },
    });
    expect(page.videos[0]!.connections[0]).toMatchObject({ marks: [], meaning: null });
  });

  it("pages by 20 videos", async () => {
    const u = await user();
    const w = await word(u.id);
    for (let k = 0; k < 21; k++) {
      const v = await video(u.id, `V${k}`, new Date(2026, 0, k + 1));
      await connect(w.id, { videoId: v.id, startMs: 0, sentence: `Unbedingt ${k}.` });
    }
    const first = (await service.connections(u.id, w.id, 0))!;
    expect([first.videos.length, first.videos[0]!.title, first.video_total]).toEqual([20, "V20", 21]);
    expect((await service.connections(u.id, w.id, 1))!.videos.map((v) => v.title)).toEqual(["V0"]);
  });

  it("never shows another user's word or connections, and only saved words", async () => {
    const u = await user();
    const other = await user();
    const w = await word(u.id);
    const theirs = await word(other.id);
    await connect(theirs.id, { videoId: null, startMs: 0, sentence: "Fremd." });
    expect((await service.connections(u.id, w.id, 0))!.videos).toEqual([]);
    expect(await service.connections(u.id, theirs.id, 0)).toBeNull();
    const unsaved = await db.vocabularyWord.create({ data: { userId: u.id, language: "de", lemma: "ja", status: "known", statusSource: "manual" } });
    expect(await service.connections(u.id, unsaved.id, 0)).toBeNull();
  });

  it("deletes one connection, keeps the word and clears a card front that pointed to it", async () => {
    const u = await user();
    const other = await user();
    const w = await word(u.id);
    const a = await connect(w.id, { videoId: null, startMs: 0, sentence: "Eins." });
    const b = await connect(w.id, { videoId: null, startMs: 1000, sentence: "Zwei." });
    await db.card.create({ data: { wordId: w.id, frontConnectionId: a.id } });

    expect(await service.deleteConnection(other.id, w.id, a.id)).toBeNull();
    expect(await service.deleteConnection(u.id, w.id, a.id)).toEqual({ word_id: w.id, connections: 1 });
    expect(await service.deleteConnection(u.id, w.id, a.id)).toBeNull();
    expect((await db.card.findUniqueOrThrow({ where: { wordId: w.id } })).frontConnectionId).toBeNull();
    expect(await service.deleteConnection(u.id, w.id, b.id)).toEqual({ word_id: w.id, connections: 0 });
    expect(await db.vocabularyWord.count({ where: { id: w.id } })).toBe(1);
  });
});
