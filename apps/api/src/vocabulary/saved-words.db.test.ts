import { NotFoundException } from "@nestjs/common";
import { db } from "@linguastream/db";
import { SavedWordsController } from "./saved-words.controller";
import { SavedWordsRepository } from "./saved-words.repository";

const controller = new SavedWordsController(new SavedWordsRepository());

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `learner-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

async function video(userId: string) {
  n++;
  return db.video.create({ data: { userId, youtubeVideoId: `yt-${n}`, title: "Hamburg", channelName: "Kanal", language: "de" } });
}

async function line(videoId: string, index: number, text: string) {
  n++;
  const track = await db.track.create({
    data: { videoId, youtubeTrackId: "a.de", language: "de", isAutoCaptions: true, rawJson3: new Uint8Array([1]), contentHash: `h-${n}`, processingVersion: 1, status: "ready" },
  });
  const words = text.split(" ").map((t, i) => ({ i, text: t, start_ms: 0, pos: "ADV", lemma: t.replace(/[^\p{L}]/gu, "").toLowerCase() }));
  return db.line.create({ data: { trackId: track.id, index, startMs: index * 1000, endMs: index * 1000 + 900, text, rawText: text, words, lemmas: words.map((w) => w.lemma) } });
}

async function word(userId: string, lemma: string, extra: { ownTranslation?: string; addedAt?: Date | null } = {}) {
  return db.vocabularyWord.create({
    data: { userId, language: "de", lemma, status: "learning", statusSource: "save", savedAt: new Date(), addedAt: new Date(), ...extra },
  });
}

async function connect(wordId: string, videoId: string, lineId: string | null, startMs: number, sentence: string, meaning?: object) {
  return db.connection.create({
    data: { wordId, videoId, lineId, youtubeVideoId: "yt", videoTitle: "Hamburg", startMs, endMs: startMs + 900, sentence, ...(meaning ? { meaning } : {}) },
  });
}

const as = (id: string) => ({ id, firebaseUid: "uid" });

describe("saved words of a video (Postgres)", () => {
  it("lists each word once at its first moment in this video, ordered by time", async () => {
    const u = await user();
    const v = await video(u.id);
    const other = await video(u.id);
    const early = await line(v.id, 1, "Das ist unbedingt gut.");
    const late = await line(v.id, 9, "Unbedingt warm essen.");
    const wecker = await line(v.id, 5, "Stellt euch einen Wecker.");
    const unbedingt = await word(u.id, "unbedingt", { ownTranslation: "обовʼязково" });
    const weckerWord = await word(u.id, "wecker");
    await connect(unbedingt.id, v.id, late.id, 9000, late.text);
    await connect(unbedingt.id, v.id, early.id, 1000, early.text);
    await connect(weckerWord.id, v.id, wecker.id, 5000, wecker.text, { entry_word: "Wecker", entry_pos: "noun", sense_index: 0, gloss: "alarm clock", source: "single" });
    await connect(weckerWord.id, other.id, null, 100, "Anderswo.");
    const removed = await word(u.id, "weg", { addedAt: null });
    await connect(removed.id, v.id, null, 3000, "Weg.");

    const stranger = await user();
    const theirs = await word(stranger.id, "gut");
    await connect(theirs.id, v.id, null, 2000, "Gut.");

    const result = await controller.list(as(u.id), { videoId: v.id });
    expect(result.words).toEqual([
      {
        word_id: unbedingt.id,
        lemma: "unbedingt",
        own_translation: "обовʼязково",
        meaning_gloss: null,
        start_ms: 1000,
        sentence: "Das ist unbedingt gut.",
        marks: [{ start: 8, end: 17 }],
      },
      {
        word_id: weckerWord.id,
        lemma: "wecker",
        own_translation: null,
        meaning_gloss: "alarm clock",
        start_ms: 5000,
        sentence: "Stellt euch einen Wecker.",
        marks: [{ start: 18, end: 24 }],
      },
    ]);
  });

  it("is empty for a video without saved words and not found for someone else's video", async () => {
    const u = await user();
    const v = await video(u.id);
    expect(await controller.list(as(u.id), { videoId: v.id })).toEqual({ words: [] });
    const stranger = await user();
    await expect(controller.list(as(stranger.id), { videoId: v.id })).rejects.toBeInstanceOf(NotFoundException);
  });
});
