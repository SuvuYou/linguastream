import { db } from "@linguastream/db";
import { SenseRepository } from "./sense.repository";

const repo = new SenseRepository();
let n = 0;

async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `s${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

const pick = { entry_word: "aber", entry_pos: "conj", sense_index: 0, gloss: "але", source: "ai" as const };

describe("SenseRepository (Postgres)", () => {
  it("keeps one pick per user, lemma and sentence, and the learner's choice replaces the AI's", async () => {
    const a = await user();
    const b = await user();
    const key = { userId: a.id, language: "de", lemma: "aber", sentenceHash: "h1" };
    expect(await repo.find(key)).toBeNull();
    await repo.save(key, pick);
    await repo.save(key, { ...pick, sense_index: 1, gloss: null, source: "user" });
    expect(await repo.find(key)).toEqual({ ...pick, sense_index: 1, gloss: null, source: "user" });
    expect(await repo.find({ ...key, userId: b.id })).toBeNull();
    expect(await repo.find({ ...key, sentenceHash: "h2" })).toBeNull();

    await db.user.delete({ where: { id: a.id } });
    expect(await db.sensePick.count()).toBe(0);
  });

  it("marks the user's connections from that line, leaving set meanings unless overwriting", async () => {
    const a = await user();
    const word = await db.vocabularyWord.create({
      data: { userId: a.id, language: "de", lemma: "aber", status: "learning", statusSource: "save" },
    });
    const video = await db.video.create({
      data: { userId: a.id, youtubeVideoId: "yt", title: "T", durationMs: 1000, language: "de" },
    });
    const track = await db.track.create({
      data: {
        videoId: video.id,
        youtubeTrackId: "a.de",
        language: "de",
        isAutoCaptions: true,
        rawJson3: new Uint8Array([1]),
        contentHash: "h",
        processingVersion: 1,
        status: "ready",
      },
    });
    const line = await db.line.create({
      data: { trackId: track.id, index: 0, startMs: 0, endMs: 900, text: "x", rawText: "x", words: [] },
    });
    const base = { wordId: word.id, lineId: line.id, youtubeVideoId: "yt", videoTitle: "T", startMs: 0, endMs: 900, sentence: "x" };
    await db.connection.create({ data: base });
    const owner = { userId: a.id, language: "de", lemma: "aber" };

    await repo.markConnections(owner, line.id, pick, false);
    await repo.markConnections(owner, line.id, { ...pick, sense_index: 1 }, false);
    expect((await db.connection.findFirstOrThrow()).meaning).toEqual(pick);
    await repo.markConnections(owner, line.id, { ...pick, sense_index: 1, source: "user" }, true);
    expect((await db.connection.findFirstOrThrow()).meaning).toMatchObject({ sense_index: 1, source: "user" });
  });
});
