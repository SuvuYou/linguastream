import { db } from "@linguastream/db";
import { sentenceHash } from "../dictionary/sense.service";
import { WordPlacesRepository } from "./word-places.repository";
import { WordPlacesService } from "./word-places.service";

const service = new WordPlacesService(new WordPlacesRepository());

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

type W = { text: string; lemma: string; pos?: string; particle_of?: number };

async function track(videoId: string, lines: { text: string; words: W[]; translation?: string }[], status: "ready" | "failed" = "ready", createdAt = new Date()) {
  n++;
  const t = await db.track.create({
    data: { videoId, youtubeTrackId: "a.de", language: "de", isAutoCaptions: true, rawJson3: new Uint8Array([1]), contentHash: `h-${n}`, processingVersion: 1, status, createdAt },
  });
  const translation = await db.trackTranslation.create({ data: { trackId: t.id, language: "uk", status: "ready" } });
  const created = [];
  for (const [index, line] of lines.entries()) {
    const words = line.words.map((w, i) => ({ i, start_ms: 0, pos: "ADV", ...w }));
    const row = await db.line.create({
      data: { trackId: t.id, index, startMs: index * 1000, endMs: index * 1000 + 900, text: line.text, rawText: line.text, words, lemmas: [...new Set(words.map((w) => w.lemma))] },
    });
    if (line.translation) await db.lineTranslation.create({ data: { translationId: translation.id, lineId: row.id, text: line.translation } });
    created.push(row);
  }
  return created;
}

const said = (text: string, lemma = "unbedingt"): { text: string; words: W[] } => ({
  text,
  words: text.split(" ").map((t) => ({ text: t, lemma: t.replace(/[^\p{L}]/gu, "") === "unbedingt" ? lemma : t.toLowerCase().replace(/[^\p{L}]/gu, "") })),
});

async function word(userId: string, lemma = "unbedingt") {
  return db.vocabularyWord.create({ data: { userId, language: "de", lemma, status: "learning", statusSource: "save", savedAt: new Date() } });
}

async function connect(wordId: string, place: { videoId: string | null; lineId: string | null; startMs: number; sentence: string }, meaning?: object) {
  return db.connection.create({
    data: { wordId, youtubeVideoId: "yt", videoTitle: "Alt", endMs: place.startMs + 900, translation: "saved translation", ...place, ...(meaning ? { meaning } : {}) },
  });
}

const pick = { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely", source: "ai" };

describe("WordPlacesService (Postgres)", () => {
  it("lists every place in the newest ready tracks by video, newest first, with what is on the card", async () => {
    const u = await user();
    const old = await video(u.id, "Kochen", new Date("2026-11-01"));
    const recent = await video(u.id, "Hamburg", new Date("2026-11-20"));
    await track(old.id, [said("Das ist unbedingt alt.")], "ready", new Date("2026-11-01"));
    const [a, , c] = await track(old.id, [
      { ...said("Das musst du unbedingt probieren."), translation: "Ти обовʼязково маєш спробувати." },
      said("Nein danke."),
      said("Nicht unbedingt."),
    ], "ready", new Date("2026-11-02"));
    await track(old.id, [said("Kaputt unbedingt.")], "failed", new Date("2030-01-01"));
    await track(recent.id, [
      { text: "Mach zu.", words: [{ text: "Mach", lemma: "zumachen", pos: "VERB" }, { text: "zu.", lemma: "unbedingt", particle_of: 0 }] },
      said("Unbedingt warm essen."),
    ]);
    const w = await word(u.id);
    const saved = await connect(w.id, { videoId: old.id, lineId: a!.id, startMs: 0, sentence: a!.text }, pick);
    await db.sensePick.create({ data: { userId: u.id, language: "de", lemma: "unbedingt", sentenceHash: sentenceHash(c!.text), entryWord: "unbedingt", entryPos: "adv", senseIndex: 1, gloss: "not necessarily", source: "ai" } });

    const page = (await service.places(u.id, w.id, 0))!;
    expect(page.totals).toEqual({ places: 3, videos: 2, on_card: 1 });
    expect(page.videos.map((v) => [v.title, v.channel_name, v.removed, v.places.map((p) => p.sentence)])).toEqual([
      ["Hamburg", "Kanal", false, ["Unbedingt warm essen."]],
      ["Kochen", "Kanal", false, ["Das musst du unbedingt probieren.", "Nicht unbedingt."]],
    ]);
    const [first, second] = page.videos[1]!.places;
    expect(first).toEqual({
      connection_id: saved.id,
      line_index: 0,
      i: 3,
      start_ms: 0,
      end_ms: 900,
      sentence: "Das musst du unbedingt probieren.",
      translation: "Ти обовʼязково маєш спробувати.",
      marks: [{ start: 13, end: 22 }],
      meaning: { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely" },
      on_card: true,
    });
    expect(second).toMatchObject({ connection_id: null, on_card: false, i: 1, meaning: { sense_index: 1, gloss: "not necessarily" } });
    expect(page.videos[0]!.places[0]!.meaning).toBeNull();

    const onCard = (await service.places(u.id, w.id, 0, true))!;
    expect(onCard.totals).toEqual(page.totals);
    expect([onCard.video_total, onCard.videos.map((v) => [v.title, v.places.map((p) => p.sentence)])]).toEqual([
      1,
      [["Kochen", ["Das musst du unbedingt probieren."]]],
    ]);
  });

  it("keeps connections whose line is gone in their video, and those of deleted videos in a last group", async () => {
    const u = await user();
    const v = await video(u.id, "Hamburg", new Date());
    const [line] = await track(v.id, [said("Ich will unbedingt hin.")]);
    const w = await word(u.id);
    await connect(w.id, { videoId: v.id, lineId: null, startMs: 0, sentence: "Ich will unbedingt hin." });
    await connect(w.id, { videoId: v.id, lineId: null, startMs: 5000, sentence: "Eine alte Fassung." });
    const gone = await connect(w.id, { videoId: null, lineId: null, startMs: 7000, sentence: "Aus einem gelöschten Video." });

    const page = (await service.places(u.id, w.id, 0))!;
    expect(page.totals).toEqual({ places: 3, videos: 1, on_card: 3 });
    expect(page.video_total).toBe(2);
    expect(page.videos.map((g) => [g.title, g.removed, g.youtube_video_id === null, g.places.map((p) => [p.sentence, p.on_card, p.line_index])])).toEqual([
      ["Hamburg", false, false, [["Ich will unbedingt hin.", true, line!.index], ["Eine alte Fassung.", true, null]]],
      ["Removed videos", true, true, [["Aus einem gelöschten Video.", true, null]]],
    ]);
    expect(page.videos[1]!.places[0]).toMatchObject({ connection_id: gone.id, translation: "saved translation", i: null });
  });

  it("pages by 20 videos, the removed group last", async () => {
    const u = await user();
    for (let k = 0; k < 21; k++) {
      const v = await video(u.id, `V${k}`, new Date(2026, 0, k + 1));
      await track(v.id, [said(`Unbedingt ${k}.`)]);
    }
    const w = await word(u.id);
    await connect(w.id, { videoId: null, lineId: null, startMs: 0, sentence: "Weg." });
    const first = (await service.places(u.id, w.id, 0))!;
    expect([first.videos.length, first.videos[0]!.title, first.video_total, first.totals.places]).toEqual([20, "V20", 22, 22]);
    const second = (await service.places(u.id, w.id, 1))!;
    expect(second.videos.map((v) => v.title)).toEqual(["V0", "Removed videos"]);
  });

  it("never uses another user's videos, connections or picks, and only saved words", async () => {
    const u = await user();
    const other = await user();
    const mine = await video(u.id, "Mein", new Date());
    const theirs = await video(other.id, "Fremd", new Date());
    const [line] = await track(mine.id, [said("Unbedingt ja.")]);
    await track(theirs.id, [said("Unbedingt nein.")]);
    const w = await word(u.id);
    const theirWord = await word(other.id);
    await connect(theirWord.id, { videoId: mine.id, lineId: line!.id, startMs: 0, sentence: line!.text });
    await db.sensePick.create({ data: { userId: other.id, language: "de", lemma: "unbedingt", sentenceHash: sentenceHash(line!.text), entryWord: "unbedingt", entryPos: "adv", senseIndex: 2, gloss: "x", source: "ai" } });

    const page = (await service.places(u.id, w.id, 0))!;
    expect(page.videos.map((v) => [v.title, v.places.map((p) => [p.on_card, p.meaning])])).toEqual([["Mein", [[false, null]]]]);
    expect(await service.places(other.id, w.id, 0)).toBeNull();
    const unsaved = await db.vocabularyWord.create({ data: { userId: u.id, language: "de", lemma: "ja", status: "known", statusSource: "manual" } });
    expect(await service.places(u.id, unsaved.id, 0)).toBeNull();
  });

  it("deletes one connection, keeps the word and clears a card front that pointed to it", async () => {
    const u = await user();
    const other = await user();
    const w = await word(u.id);
    const a = await connect(w.id, { videoId: null, lineId: null, startMs: 0, sentence: "Eins." });
    const b = await connect(w.id, { videoId: null, lineId: null, startMs: 1000, sentence: "Zwei." });
    await db.card.create({ data: { wordId: w.id, frontConnectionId: a.id } });

    expect(await service.deleteConnection(other.id, w.id, a.id)).toBeNull();
    expect(await service.deleteConnection(u.id, w.id, a.id)).toEqual({ word_id: w.id, on_card: 1 });
    expect(await service.deleteConnection(u.id, w.id, a.id)).toBeNull();
    expect((await db.card.findUniqueOrThrow({ where: { wordId: w.id } })).frontConnectionId).toBeNull();
    expect(await service.deleteConnection(u.id, w.id, b.id)).toEqual({ word_id: w.id, on_card: 0 });
    expect(await db.vocabularyWord.count({ where: { id: w.id } })).toBe(1);
  });
});
