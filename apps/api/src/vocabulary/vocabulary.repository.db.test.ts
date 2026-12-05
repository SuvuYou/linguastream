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

  it("reads own translations for the given lemmas, only the user's and only those set", async () => {
    const a = await user();
    const b = await user();
    await db.vocabularyWord.createMany({
      data: [
        { userId: a.id, language: "de", lemma: "Hund", status: "learning", statusSource: "save", ownTranslation: "мій пес" },
        { userId: a.id, language: "de", lemma: "Katze", status: "learning", statusSource: "save" },
        { userId: b.id, language: "de", lemma: "Katze", status: "learning", statusSource: "save", ownTranslation: "кіт" },
      ],
    });
    expect(await repo.ownTranslations(a.id, "de", ["Hund", "Katze", "Maus"])).toEqual(new Map([["Hund", "мій пес"]]));
    expect(await repo.ownTranslations(a.id, "de", [])).toEqual(new Map());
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
      expect(await repo.savedInfo(a.id, "de", "Hund", second.lineId)).toEqual({
        connections: 2,
        savedHere: true,
        personal: { word_id: word.id, own_translation: null, sense_translations: [], note: null },
      });
      expect(await repo.savedInfo(a.id, "de", "Katze", second.lineId)).toEqual({
        connections: 0,
        savedHere: false,
        personal: null,
      });
    });

    it("stores a connection over two lines, saved once and 'saved here' on both lines", async () => {
      const a = await user();
      const verbLine = await line(a.id, 5);
      const particleLine = await line(a.id, 6);
      const joined = { ...verbLine, nextLineId: particleLine.lineId, endMs: particleLine.endMs, sentence: "Zeile 5 Zeile 6" };
      await repo.save(a.id, { language: "de", lemma: "hinfallen", connection: joined });
      expect(await repo.save(a.id, { language: "de", lemma: "hinfallen", connection: joined })).toMatchObject({
        connections: 1,
        already_saved: true,
      });
      const stored = await db.connection.findFirstOrThrow({ where: { word: { userId: a.id } } });
      expect(stored).toMatchObject({ lineId: verbLine.lineId, nextLineId: particleLine.lineId, startMs: 5000, endMs: 6900 });
      expect((await repo.savedInfo(a.id, "de", "hinfallen", verbLine.lineId)).savedHere).toBe(true);
      expect((await repo.savedInfo(a.id, "de", "hinfallen", particleLine.lineId)).savedHere).toBe(true);
      const other = await line(a.id, 7);
      expect((await repo.savedInfo(a.id, "de", "hinfallen", other.lineId)).savedHere).toBe(false);
    });

    it("records when a word entered the vocabulary: the first save or own status, never moved later", async () => {
      const a = await user();
      const conn = await line(a.id, 0);
      await db.vocabularyWord.create({ data: { userId: a.id, language: "de", lemma: "Haus", status: "known", statusSource: "placement" } });
      const addedAt = async (lemma: string) =>
        (await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id, lemma } })).addedAt;
      expect(await addedAt("Haus")).toBeNull();
      await repo.setStatus(a.id, { language: "de", lemma: "Haus", status: "learning" });
      const first = await addedAt("Haus");
      expect(first).not.toBeNull();
      await repo.setStatus(a.id, { language: "de", lemma: "Haus", status: "known" });
      await repo.save(a.id, { language: "de", lemma: "Haus", connection: conn });
      expect(await addedAt("Haus")).toEqual(first);
      await repo.save(a.id, { language: "de", lemma: "Hund", connection: conn });
      expect(await addedAt("Hund")).not.toBeNull();
    });

    it("deletes a word with its connections, card and lists, only the user's", async () => {
      const a = await user();
      const b = await user();
      await repo.save(a.id, { language: "de", lemma: "Hund", connection: await line(a.id, 0) });
      const hund = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id, lemma: "Hund" } });
      const deck = await db.deck.create({ data: { userId: a.id, name: "Tiere" } });
      await db.deckWord.create({ data: { deckId: deck.id, wordId: hund.id } });
      expect(await repo.deleteWord(b.id, hund.id)).toBeNull();
      expect(await repo.deleteWord(a.id, hund.id)).toEqual({ language: "de", lemma: "Hund" });
      expect(await db.connection.count({ where: { wordId: hund.id } })).toBe(0);
      expect(await db.card.count({ where: { wordId: hund.id } })).toBe(0);
      expect(await db.deckWord.count({ where: { deckId: deck.id } })).toBe(0);
      expect(await repo.status(a.id, "de", "Hund")).toBe("unknown");
      expect(await repo.deleteWord(a.id, hund.id)).toBeNull();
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

    it("reads a saved word with its places and pinned card front, and edits it", async () => {
      const a = await user();
      const b = await user();
      const first = await line(a.id, 0);
      await repo.save(a.id, { language: "de", lemma: "Hund", connection: first });
      await repo.save(a.id, { language: "de", lemma: "Hund", connection: await line(a.id, 1) });
      await repo.setStatus(a.id, { language: "de", lemma: "Katze", status: "learning" });
      const hund = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id, lemma: "Hund" } });
      const katze = await db.vocabularyWord.findFirstOrThrow({ where: { userId: a.id, lemma: "Katze" } });

      const row = await repo.word(a.id, hund.id);
      expect(row).toMatchObject({ lemma: "Hund", placesTotal: 2, frontConnectionId: null });
      expect(row!.places.map((p) => p.sentence)).toEqual(["Zeile 1", "Zeile 0"]);
      expect(await repo.word(b.id, hund.id)).toBeNull();
      expect(await repo.word(a.id, katze.id)).toMatchObject({ lemma: "Katze", placesTotal: 0 });
      const placed = await db.vocabularyWord.create({
        data: { userId: a.id, language: "de", lemma: "Haus", status: "known", statusSource: "placement" },
      });
      expect(await repo.word(a.id, placed.id)).toBeNull();

      const pinned = row!.places[1]!.id;
      expect(await repo.hasConnection(hund.id, pinned)).toBe(true);
      expect(await repo.hasConnection(katze.id, pinned)).toBe(false);
      await repo.update(hund.id, {
        ownTranslation: "пес",
        note: "mnemonic",
        senseTranslations: [{ entry_word: "Hund", entry_pos: "noun", sense_index: 0, gloss: "dog", text: "песик" }],
        frontConnectionId: pinned,
      });
      expect(await repo.word(a.id, hund.id)).toMatchObject({
        ownTranslation: "пес",
        note: "mnemonic",
        senseTranslations: [{ text: "песик" }],
        frontConnectionId: pinned,
      });
      await db.connection.delete({ where: { id: pinned } });
      expect((await repo.word(a.id, hund.id))!.frontConnectionId).toBeNull();
    });
  });
});
