import { NotFoundException } from "@nestjs/common";
import { db } from "@linguastream/db";
import { DictionaryRepository } from "../dictionary/dictionary.repository";
import { BulkRepository } from "./bulk.repository";
import { BulkService } from "./bulk.service";
import { NotebookRepository } from "./notebook.repository";
import { NotebookService } from "./notebook.service";

const service = new BulkService(new BulkRepository(), new NotebookService(new NotebookRepository(), new DictionaryRepository()));

let n = 0;
async function user() {
  n++;
  return db.user.create({ data: { firebaseUid: `uid-${n}`, email: `b${n}@example.com`, nativeLanguage: "en", learningLanguage: "de" } });
}

async function word(userId: string, lemma: string, extra: { ownTranslation?: string; addedAt?: Date | null } = {}) {
  return db.vocabularyWord.create({
    data: { userId, language: "de", lemma, status: "learning", statusSource: "save", savedAt: new Date(), addedAt: new Date(), ...extra },
  });
}

async function connect(wordId: string, sentence: string, startMs: number, createdAt: Date) {
  return db.connection.create({
    data: { wordId, youtubeVideoId: "yt1", videoTitle: "Hamburg", startMs, endMs: startMs + 900, sentence, translation: `EN ${sentence}`, createdAt },
  });
}

describe("bulk actions (Postgres)", () => {
  it("sets the status of the user's words only", async () => {
    const u = await user();
    const other = await user();
    const a = await word(u.id, "Hund");
    const b = await word(u.id, "Katze", { addedAt: null });
    const theirs = await word(other.id, "Maus");
    expect(await service.apply(u.id, [a.id, b.id, theirs.id], { type: "set_status", status: "known" })).toEqual({ action: "set_status", affected: 2 });
    const rows = await db.vocabularyWord.findMany({ orderBy: { lemma: "asc" }, select: { lemma: true, status: true, statusSource: true, addedAt: true } });
    expect(rows.map((r) => [r.lemma, r.status, r.statusSource, r.addedAt !== null])).toEqual([
      ["Hund", "known", "manual", true],
      ["Katze", "known", "manual", true],
      ["Maus", "learning", "save", true],
    ]);
  });

  it("adds to the user's list, skips words already in it and refuses someone else's list", async () => {
    const u = await user();
    const other = await user();
    const list = await db.deck.create({ data: { userId: u.id, name: "Hamburg" } });
    const foreign = await db.deck.create({ data: { userId: other.id, name: "Theirs" } });
    const a = await word(u.id, "Hund");
    const b = await word(u.id, "Katze");
    const theirs = await word(other.id, "Maus");
    await db.deckWord.create({ data: { deckId: list.id, wordId: a.id } });
    expect(await service.apply(u.id, [a.id, b.id, theirs.id], { type: "add_to_list", list_id: list.id })).toEqual({ action: "add_to_list", affected: 1 });
    expect((await db.deckWord.findMany({ where: { deckId: list.id } })).length).toBe(2);
    await expect(service.apply(u.id, [a.id], { type: "add_to_list", list_id: foreign.id })).rejects.toBeInstanceOf(NotFoundException);

    expect(await service.apply(u.id, [a.id, theirs.id], { type: "remove_from_list", list_id: list.id })).toEqual({ action: "remove_from_list", affected: 1 });
    expect((await db.deckWord.findMany({ where: { deckId: list.id } })).map((d) => d.wordId)).toEqual([b.id]);
    await expect(service.apply(u.id, [a.id], { type: "remove_from_list", list_id: foreign.id })).rejects.toBeInstanceOf(NotFoundException);
  });

  it("deletes the user's words with their connections, card and list entries", async () => {
    const u = await user();
    const other = await user();
    const a = await word(u.id, "Hund");
    const theirs = await word(other.id, "Maus");
    const c = await connect(a.id, "Der Hund.", 1000, new Date());
    await db.card.create({ data: { wordId: a.id, frontConnectionId: c.id } });
    const list = await db.deck.create({ data: { userId: u.id, name: "L" } });
    await db.deckWord.create({ data: { deckId: list.id, wordId: a.id } });
    expect(await service.apply(u.id, [a.id, theirs.id], { type: "delete" })).toEqual({ action: "delete", affected: 1 });
    expect(await db.vocabularyWord.count()).toBe(1);
    expect([await db.connection.count(), await db.card.count(), await db.deckWord.count()]).toEqual([0, 0, 0]);
  });

  it("exports in the given order with the card's front sentence, else the first saved one", async () => {
    const u = await user();
    const other = await user();
    const hund = await word(u.id, "Hund", { ownTranslation: "dog (mine)" });
    await connect(hund.id, "Der Hund schläft.", 5000, new Date("2026-11-02"));
    const front = await connect(hund.id, "Ein Hund bellt.", 9000, new Date("2026-11-03"));
    await db.card.create({ data: { wordId: hund.id, frontConnectionId: front.id } });
    const katze = await word(u.id, "Katze");
    await connect(katze.id, "Die zweite Katze.", 3000, new Date("2026-11-05"));
    await connect(katze.id, "Die erste Katze.", 2000, new Date("2026-11-01"));
    const bare = await word(u.id, "Maus");
    const theirs = await word(other.id, "Vogel");

    const lines = (await service.exportAnki(u.id, [katze.id, theirs.id, hund.id, bare.id])).trim().split("\n").slice(3);
    expect(lines.map((line) => line.split("\t")[0])).toEqual(["Katze", "Hund", "Maus"]);
    expect(lines[0]).toContain("Die erste Katze.");
    expect(lines[1]).toContain("dog (mine)<br><br>Ein Hund bellt.<br><br><i>EN Ein Hund bellt.</i>");
    expect(lines[1]).toContain("t=9s");
    expect(lines[2]).toBe(["Maus", "", "linguastream"].join("\t"));
  });
});
