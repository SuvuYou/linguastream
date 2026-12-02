import { db } from "@linguastream/db";
import { ReviewRepository } from "./review.repository";

const repo = new ReviewRepository();
const NOW = new Date("2026-12-01T10:00:00Z");

let n = 0;
async function word(userId: string, lemma: string, due: Date, connections = 0) {
  const w = await db.vocabularyWord.create({
    data: { userId, language: "de", lemma, status: "learning", statusSource: "save", savedAt: NOW },
  });
  const card = await db.card.create({ data: { wordId: w.id, due } });
  for (let i = 0; i < connections; i++)
    await db.connection.create({
      data: {
        wordId: w.id,
        youtubeVideoId: "yt-1",
        videoTitle: "Ein Tag",
        startMs: i * 1000,
        endMs: i * 1000 + 900,
        sentence: `${lemma} ${i}`,
      },
    });
  return card;
}

async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `uid-${n}`, email: `l${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

describe("ReviewRepository (Postgres)", () => {
  it("lists only the user's due cards, oldest due first, with the word and its connections", async () => {
    const a = await user();
    const b = await user();
    await word(a.id, "später", new Date("2026-12-02T00:00:00Z"));
    const second = await word(a.id, "Hund", new Date("2026-12-01T09:00:00Z"), 2);
    const first = await word(a.id, "Katze", new Date("2026-11-30T00:00:00Z"));
    await word(b.id, "fremd", new Date("2026-11-01T00:00:00Z"));

    const due = await repo.dueCards(a.id, NOW, 20);
    expect(due.map((c) => c.id)).toEqual([first.id, second.id]);
    expect(due[1]!.word).toMatchObject({ lemma: "Hund", nativeLanguage: "uk", connectionCount: 2 });
    expect(due[1]!.word.connections.map((c) => c.sentence).sort()).toEqual(["Hund 0", "Hund 1"]);
    expect(due[1]!.word.connections[0]!.line).toBeNull();
    expect(due[1]!.frontConnection).toBeNull();
    expect(await repo.dueCards(a.id, NOW, 1)).toHaveLength(1);
    expect(await repo.dueCount(a.id, NOW)).toBe(2);
  });

  it("finds a card for its owner only, and saves a grade with its review log", async () => {
    const a = await user();
    const b = await user();
    const card = await word(a.id, "Hund", NOW);
    const before = await repo.cardForUser(a.id, card.id);
    expect(before).toMatchObject({ state: "new", reps: 0, lastReview: null });
    expect(await repo.cardForUser(b.id, card.id)).toBeNull();

    const after = { ...before!, state: "learning" as const, reps: 1, due: new Date("2026-12-01T10:10:00Z"), lastReview: NOW, stability: 2.3 };
    await repo.grade({ cardId: card.id, before: before!, after, rating: 3, durationMs: 4000, reviewedAt: NOW });

    expect(await repo.cardForUser(a.id, card.id)).toMatchObject({ state: "learning", reps: 1, stability: 2.3, lastReview: NOW });
    const log = await db.reviewLog.findFirstOrThrow({ where: { cardId: card.id } });
    expect(log).toMatchObject({ rating: 3, durationMs: 4000, reviewedAt: NOW });
    expect(log.stateBefore).toMatchObject({ state: "new", reps: 0, lastReview: null, due: before!.due.toISOString() });
  });

  it("reads the newest review log back as a schedule and undoes it", async () => {
    const a = await user();
    const card = await word(a.id, "Hund", NOW);
    const before = (await repo.cardForUser(a.id, card.id))!;
    const mid = { ...before, state: "learning" as const, reps: 1, lastReview: NOW };
    await repo.grade({ cardId: card.id, before, after: mid, rating: 3, durationMs: null, reviewedAt: NOW });
    const later = new Date("2026-12-01T10:10:00Z");
    await repo.grade({ cardId: card.id, before: mid, after: { ...mid, reps: 2, state: "review" }, rating: 3, durationMs: null, reviewedAt: later });

    const last = await repo.lastLog(a.id, card.id);
    expect(last?.before).toEqual(mid);
    expect(await repo.lastLog((await user()).id, card.id)).toBeNull();
    await repo.undo(card.id, last!.id, last!.before);
    expect(await repo.cardForUser(a.id, card.id)).toMatchObject({ state: "learning", reps: 1 });
    expect(await db.reviewLog.count({ where: { cardId: card.id } })).toBe(1);
  });
});
