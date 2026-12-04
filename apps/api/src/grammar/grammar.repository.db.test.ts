import { db } from "@linguastream/db";
import { GrammarRepository } from "./grammar.repository";

const repo = new GrammarRepository();

const entry = (word: string, gender: string | null) =>
  db.dictionaryEntry.create({
    data: { language: "de", word, wordLower: word.toLowerCase(), pos: "noun", gender, senses: [], senseCount: 0 },
  });

describe("GrammarRepository (Postgres)", () => {
  it("reads one line of the user's ready track only", async () => {
    const owner = await db.user.create({ data: { firebaseUid: "gr-1", email: "gr-1@example.com", nativeLanguage: "en", learningLanguage: "de" } });
    const other = await db.user.create({ data: { firebaseUid: "gr-2", email: "gr-2@example.com", nativeLanguage: "en", learningLanguage: "de" } });
    const video = await db.video.create({ data: { userId: owner.id, youtubeVideoId: "gr-yt", title: "Ein Tag", language: "de" } });
    const track = await db.track.create({
      data: { videoId: video.id, youtubeTrackId: "a.de", language: "de", isAutoCaptions: true, rawJson3: new Uint8Array([1]), contentHash: "gr", processingVersion: 1, status: "ready" },
    });
    const words = [{ i: 0, text: "Hund", start_ms: 0, pos: "NOUN", morph: "Case=Nom" }];
    await db.line.create({ data: { trackId: track.id, index: 2, startMs: 0, endMs: 900, text: "Hund", rawText: "Hund", words } });
    expect(await repo.line(owner.id, video.id, 2)).toEqual({ language: "de", words });
    expect(await repo.line(owner.id, video.id, 3)).toBeNull();
    expect(await repo.line(other.id, video.id, 2)).toBeNull();
  });

  it("gives a noun's gender, or null when its entries disagree", async () => {
    await entry("Hund", "m");
    await entry("Hund", "m");
    await entry("Band", "m");
    await entry("Band", "n");
    await entry("Leute", null);
    const nouns = await repo.nouns("de", ["Hund", "Band", "Leute", "Unbekannt"]);
    expect(Object.fromEntries(nouns)).toEqual({ Hund: { gender: "m" }, Band: { gender: null }, Leute: { gender: null } });
    expect(await repo.nouns("de", [])).toEqual(new Map());
  });
});
