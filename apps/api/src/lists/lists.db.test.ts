import { ConflictException, NotFoundException } from "@nestjs/common";
import { DEFAULT_CARD_LAYOUT, LIST_MAX } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { ListsRepository } from "./lists.repository";
import { ListsService } from "./lists.service";

const NOW = new Date("2026-12-04T12:00:00Z");
const service = new ListsService(new ListsRepository(), () => NOW);

let n = 0;
async function user() {
  n++;
  return db.user.create({ data: { firebaseUid: `uid-${n}`, email: `w${n}@example.com`, nativeLanguage: "en", learningLanguage: "de" } });
}

async function word(userId: string, lemma: string, due?: Date) {
  const w = await db.vocabularyWord.create({ data: { userId, language: "de", lemma, status: "learning", statusSource: "save", addedAt: NOW } });
  if (due) await db.card.create({ data: { wordId: w.id, due } });
  return w;
}

describe("ListsService (Postgres)", () => {
  it("creates lists with a default icon and lists them by name with words and due cards", async () => {
    const u = await user();
    const other = await user();
    const berlin = await service.create(u.id, { name: "berlin", color: "#C4B5FD" });
    const alpha = await service.create(u.id, { name: "Alpha", description: "A1", icon: "★", color: "#83BAE7" });
    await service.create(other.id, { name: "Fremd", color: "#83BAE7" });
    expect(berlin).toMatchObject({ name: "berlin", icon: "B", description: null, words: 0, due: 0 });

    const due = await word(u.id, "Hafen", new Date("2026-12-01"));
    const later = await word(u.id, "Wecker", new Date("2027-01-01"));
    const plain = await word(u.id, "ruhig");
    await db.deckWord.createMany({
      data: [due, later, plain].map((w) => ({ deckId: berlin.id, wordId: w.id })).concat({ deckId: alpha.id, wordId: due.id }),
    });

    const lists = await service.all(u.id);
    expect(lists.map((l) => [l.name, l.icon, l.color, l.description, l.words, l.due])).toEqual([
      ["Alpha", "★", "#83BAE7", "A1", 1, 1],
      ["berlin", "B", "#C4B5FD", null, 3, 1],
    ]);
  });

  it("refuses a name in use, ignoring case, and more than the maximum", async () => {
    const u = await user();
    await service.create(u.id, { name: "Hamburg", color: "#83BAE7" });
    await expect(service.create(u.id, { name: "hamburg", color: "#83BAE7" })).rejects.toBeInstanceOf(ConflictException);
    await db.deck.createMany({ data: Array.from({ length: LIST_MAX - 1 }, (_, i) => ({ userId: u.id, name: `L${i}` })) });
    await expect(service.create(u.id, { name: "One more", color: "#83BAE7" })).rejects.toBeInstanceOf(ConflictException);
  });

  it("edits and deletes only the user's lists; deleting keeps the words", async () => {
    const u = await user();
    const other = await user();
    const list = await service.create(u.id, { name: "Hamburg", color: "#83BAE7" });
    const second = await service.create(u.id, { name: "Kitchen", color: "#83BAE7" });
    const theirs = await service.create(other.id, { name: "Theirs", color: "#83BAE7" });
    const w = await word(u.id, "Hafen");
    await db.deckWord.create({ data: { deckId: list.id, wordId: w.id } });

    expect(await service.update(u.id, list.id, { name: "Hamburg 2026", description: "Trip", icon: "✈", color: "#9EE6B8" })).toMatchObject({
      name: "Hamburg 2026",
      description: "Trip",
      icon: "✈",
      color: "#9EE6B8",
      words: 1,
    });
    expect(await service.update(u.id, list.id, { description: "" })).toMatchObject({ description: null });
    await expect(service.update(u.id, list.id, { name: "KITCHEN" })).rejects.toBeInstanceOf(ConflictException);
    expect(await service.update(u.id, second.id, { name: "kitchen" })).toMatchObject({ name: "kitchen" });
    await expect(service.update(u.id, theirs.id, { name: "Mine" })).rejects.toBeInstanceOf(NotFoundException);

    await expect(service.delete(u.id, theirs.id)).rejects.toBeInstanceOf(NotFoundException);
    expect(await service.delete(u.id, list.id)).toEqual({ list_id: list.id });
    expect(await db.vocabularyWord.count({ where: { id: w.id } })).toBe(1);
    expect(await db.deckWord.count()).toBe(0);
  });

  it("shows older lists with a missing icon or another colour", async () => {
    const u = await user();
    await db.deck.create({ data: { userId: u.id, name: "ältere", color: "#123456" } });
    expect((await service.all(u.id))[0]).toMatchObject({ icon: "Ä", color: "#83BAE7" });
  });
  it("stores a card layout per list and goes back to the default with null", async () => {
    const u = await user();
    const list = await service.create(u.id, { name: "Küche", color: "#83BAE7" });
    expect(list.card_layout).toBeNull();
    const layout = [...DEFAULT_CARD_LAYOUT].reverse().map((row) => ({ ...row, shown: row.section !== "note" }));
    expect((await service.update(u.id, list.id, { card_layout: layout })).card_layout).toEqual(layout);
    expect((await service.all(u.id))[0]!.card_layout).toEqual(layout);
    expect((await service.update(u.id, list.id, { name: "Kochen" })).card_layout).toEqual(layout);
    expect((await service.update(u.id, list.id, { card_layout: null })).card_layout).toBeNull();
  });
});
