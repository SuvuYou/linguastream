import { db } from "@linguastream/db";
import { VocabularyRepository } from "./vocabulary.repository";

const repo = new VocabularyRepository();

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `learner-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

describe("VocabularyRepository (Postgres)", () => {
  it("sets, changes and reads a status per user, language and case-sensitive lemma", async () => {
    const a = await user();
    const b = await user();
    expect(await repo.status(a.id, "de", "Hund")).toBe("unknown");

    await repo.setStatus(a.id, { language: "de", lemma: "Hund", status: "learning" });
    await repo.setStatus(a.id, { language: "de", lemma: "Hund", status: "known" });
    await repo.setStatus(a.id, { language: "de", lemma: "essen", status: "ignored" });
    await repo.setStatus(b.id, { language: "de", lemma: "Hund", status: "learning" });

    expect(await repo.status(a.id, "de", "Hund")).toBe("known");
    expect(await repo.status(a.id, "de", "hund")).toBe("unknown");
    expect(await repo.statuses(a.id, "de", ["Hund", "essen", "Katze"])).toEqual(
      new Map([
        ["Hund", "known"],
        ["essen", "ignored"],
      ]),
    );
    expect(await repo.statuses(b.id, "de", ["Hund"])).toEqual(new Map([["Hund", "learning"]]));
    expect(await repo.statuses(a.id, "de", [])).toEqual(new Map());
    expect(await db.vocabularyWord.count({ where: { userId: a.id } })).toBe(2);
  });

  it("keeps a saved word's row when it goes back to unknown, marked as a manual change", async () => {
    const a = await user();
    await db.vocabularyWord.create({
      data: { userId: a.id, language: "de", lemma: "Hund", status: "learning", statusSource: "save", savedAt: new Date() },
    });
    await repo.setStatus(a.id, { language: "de", lemma: "Hund", status: "unknown" });
    const row = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id } });
    expect([row.status, row.statusSource, row.savedAt !== null]).toEqual(["unknown", "manual", true]);
  });

  describe("save", () => {
    async function line(userId: string, index: number) {
      const video = await db.video.upsert({
        where: { userId_youtubeVideoId: { userId, youtubeVideoId: "yt-1" } },
        create: { userId, youtubeVideoId: "yt-1", title: "Ein Tag", durationMs: 60_000, language: "de" },
        update: {},
      });
      const track =
        (await db.track.findFirst({ where: { videoId: video.id } })) ??
        (await db.track.create({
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
        }));
      const row = await db.line.create({
        data: { trackId: track.id, index, startMs: index * 1000, endMs: index * 1000 + 900, text: `Zeile ${index}`, rawText: "x", words: [] },
      });
      return {
        videoId: video.id,
        lineId: row.id,
        youtubeVideoId: "yt-1",
        videoTitle: "Ein Tag",
        startMs: row.startMs,
        endMs: row.endMs,
        sentence: row.text,
        translation: null,
        pos: "NOUN",
        grammar: { Case: "Nom" },
      };
    }

    it("creates the word, its card and a connection, and only one connection per line", async () => {
      const a = await user();
      const first = await line(a.id, 0);
      expect(await repo.save(a.id, { language: "de", lemma: "Hund", connection: first })).toEqual({
        language: "de",
        lemma: "Hund",
        status: "learning",
        connections: 1,
        already_saved: false,
      });
      expect(await repo.save(a.id, { language: "de", lemma: "Hund", connection: first })).toMatchObject({
        connections: 1,
        already_saved: true,
      });
      const second = await line(a.id, 1);
      expect(await repo.save(a.id, { language: "de", lemma: "Hund", connection: second })).toMatchObject({
        connections: 2,
        already_saved: false,
      });
      const word = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id }, include: { card: true, connections: true } });
      expect([word.statusSource, word.savedAt !== null, word.card !== null]).toEqual(["save", true, true]);
      expect(word.connections[0]).toMatchObject({ sentence: "Zeile 0", grammar: { Case: "Nom" }, youtubeVideoId: "yt-1" });
      expect(await db.card.count()).toBe(1);
      expect(await repo.savedInfo(a.id, "de", "Hund", second.lineId)).toEqual({ connections: 2, savedHere: true });
      expect(await repo.savedInfo(a.id, "de", "Katze", second.lineId)).toEqual({ connections: 0, savedHere: false });
    });

    it("moves unknown and ignored words to learning but keeps a known word known", async () => {
      const a = await user();
      const conn = await line(a.id, 0);
      await repo.setStatus(a.id, { language: "de", lemma: "Hund", status: "ignored" });
      await repo.setStatus(a.id, { language: "de", lemma: "Katze", status: "known" });
      expect((await repo.save(a.id, { language: "de", lemma: "Hund", connection: conn })).status).toBe("learning");
      expect((await repo.save(a.id, { language: "de", lemma: "Katze", connection: conn })).status).toBe("known");
      const katze = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id, lemma: "Katze" } });
      expect(katze.statusSource).toBe("manual");
    });
  });
});
