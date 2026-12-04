import { describe, expect, it, vi } from "vitest";
import type { DictionaryEntry } from "@linguastream/contracts";
import { glossKey, type DictionaryRepository } from "../dictionary/dictionary.repository";
import type { DueCard, ReviewRepository } from "./review.repository";
import { ReviewService } from "./review.service";
import { ReviewScheduler, type Schedule } from "./scheduler";

const NOW = new Date("2026-12-01T10:00:00Z");
const ID = (n: number) => `0190f3c2-7d1a-7c00-8a00-00000000000${n}`;

const schedule: Schedule = {
  due: NOW,
  stability: 0,
  difficulty: 0,
  scheduledDays: 0,
  learningSteps: 0,
  reps: 0,
  lapses: 0,
  state: "new",
  lastReview: null,
};

const connection = (n: number) => ({
  id: ID(n),
  videoId: ID(9),
  youtubeVideoId: "yt-1",
  videoTitle: "Ein Tag",
  startMs: n * 1000,
  endMs: n * 1000 + 900,
  sentence: `Der Hund ${n}.`,
  translation: null,
  pos: "NOUN",
  meaning: n === 2 ? { entry_word: "Hund", entry_pos: "noun", sense_index: 0, gloss: "пес", source: "user" } : null,
  line: {
    words: [
      { i: 0, text: "Der", start_ms: 0, lemma: "der", pos: "DET" },
      { i: 1, text: "Hund", start_ms: 100, lemma: "Hund", pos: "NOUN" },
      { i: 2, text: `${n}.`, start_ms: 200, lemma: `${n}`, pos: "NUM" },
    ],
  },
});

const card = (lemma: string, connections = [connection(1), connection(2)], front: DueCard["frontConnection"] = null): DueCard => ({
  id: ID(1),
  ...schedule,
  knownHintAfter: null,
  frontConnection: front,
  word: {
    id: ID(2),
    language: "de",
    lemma,
    status: "learning",
    ownTranslation: null,
    senseTranslations: [{ entry_word: "Hund", entry_pos: "noun", sense_index: 0, gloss: "dog (animal)", text: "пес" }, { bad: 1 }],
    note: "my note",
    nativeLanguage: "uk",
    connectionCount: connections.length,
    connections,
  },
});

const hund: DictionaryEntry = {
  word: "Hund",
  pos: "noun",
  gender: "m",
  plural: "Hunde",
  flags: [],
  senses: [{ gloss: "dog (animal)", glosses: ["dog"], tags: [], example: null, example_en: null }],
  ipa: [],
  syllables: [],
};

function setup(due: DueCard[] = [card("Hund")], streak = 0) {
  const reviews = {
    streaks: vi.fn(async (_u: string, ids: readonly string[]) => new Map(ids.map((id) => [id, streak]))),
    hintState: vi.fn(async (_u: string, id: string) =>
      id === ID(1) ? { status: "learning" as const, scheduledDays: 30, knownHintAfter: null } : null,
    ),
    snoozeKnownHint: vi.fn(async () => {}),
    dueCards: vi.fn(async () => due),
    dueCount: vi.fn(async () => 7),
    ownsList: vi.fn(async (_u: string, listId: string) => listId === "list-1"),
    cardForUser: vi.fn(async (_u: string, id: string) => (id === ID(1) ? schedule : null)),
    grade: vi.fn(async () => {}),
    lastLog: vi.fn(async (_u: string, cardId: string) =>
      cardId === ID(1) ? { id: "log-1", before: { ...schedule, state: "review" as const, scheduledDays: 4 } } : null,
    ),
    undo: vi.fn(async () => {}),
  };
  const dictionary = {
    fullEntries: vi.fn(async (_l: string, lemma: string) => (lemma === "Hund" ? [hund] : [])),
    glossTranslations: vi.fn(async () => new Map([[glossKey({ word: "Hund", pos: "noun", gloss: "dog" }), "собака"]])),
    aiWords: vi.fn(async () => new Map([["Schulterblick", { pos: "noun", gender: "m", gloss: "погляд", parts: ["Schulter", "Blick"] }]])),
  };
  const service = new ReviewService(
    reviews as unknown as ReviewRepository,
    dictionary as unknown as DictionaryRepository,
    new ReviewScheduler(false),
    () => NOW,
    () => 0.99,
  );
  return { service, reviews, dictionary };
}

describe("ReviewService", () => {
  it("reviews one of the user's lists, and nothing for someone else's", async () => {
    const { service, reviews } = setup();
    expect((await service.queue("u1", 20, "list-1"))!.due_count).toBe(7);
    expect(reviews.dueCards).toHaveBeenCalledWith("u1", NOW, 20, "list-1");
    expect(reviews.dueCount).toHaveBeenCalledWith("u1", NOW, "list-1");
    expect(await service.queue("u1", 20, "list-2")).toBeNull();
  });

  it("counts cards due until a time in the next 8 days, for the user's list only", async () => {
    const { service, reviews } = setup();
    const until = new Date("2026-12-02T22:59:59Z");
    expect(await service.upcoming("u1", until)).toEqual({ due_count: 7 });
    expect(reviews.dueCount).toHaveBeenCalledWith("u1", until, undefined);
    expect(await service.upcoming("u1", until, "list-1")).toEqual({ due_count: 7 });
    expect(await service.upcoming("u1", until, "list-2")).toBeNull();
    expect(await service.upcoming("u1", new Date("2026-12-01T09:00:00Z"))).toBe("out-of-range");
    expect(await service.upcoming("u1", new Date("2026-12-09T10:00:01Z"))).toBe("out-of-range");
  });

  it("builds due cards with a random connection, the native gloss, meanings and next due dates", async () => {
    const { service, reviews } = setup();
    const queue = (await service.queue("u1", 20))!;
    expect(reviews.dueCards).toHaveBeenCalledWith("u1", NOW, 20, undefined);
    expect(queue.due_count).toBe(7);
    expect(queue.cards[0]).toMatchObject({
      card_id: ID(1),
      state: "new",
      word: { lemma: "Hund", status: "learning", note: "my note" },
      front: {
        id: ID(2),
        sentence: "Der Hund 2.",
        start_ms: 2000,
        highlight: ["Hund"],
        meaning: { entry_word: "Hund", entry_pos: "noun", sense_index: 0 },
      },
      connections: 2,
      gloss: "собака",
      gloss_language: "uk",
      entries: [hund],
      ai: null,
    });
    expect(queue.cards[0]!.next.good).toBe("2026-12-01T10:10:00.000Z");
    expect(queue.cards[0]!.word.sense_translations).toEqual([
      { entry_word: "Hund", entry_pos: "noun", sense_index: 0, gloss: "dog (animal)", text: "пес" },
    ]);
  });

  it("shows the pinned place on the front instead of a random one", async () => {
    const { service } = setup([card("Hund", [connection(1), connection(2)], connection(1))]);
    const [only] = (await service.queue("u1", 20))!.cards;
    expect(only!.front).toMatchObject({ id: ID(1), sentence: "Der Hund 1." });
  });

  it("uses the AI entry for a word missing from the dictionary, and no front without connections", async () => {
    const { service } = setup([card("Schulterblick", [])]);
    const [only] = (await service.queue("u1", 20))!.cards;
    expect(only).toMatchObject({ front: null, connections: 0, gloss: "погляд", entries: [], ai: { parts: ["Schulter", "Blick"] } });
  });

  it("grades a card, logs the state before and answers the new schedule", async () => {
    const { service, reviews } = setup();
    expect(await service.grade("u1", ID(1), { rating: 3, duration_ms: 4000 })).toEqual({
      card_id: ID(1),
      state: "learning",
      due: "2026-12-01T10:10:00.000Z",
      scheduled_days: 0,
      due_count: 7,
    });
    expect(reviews.grade).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: ID(1), before: schedule, rating: 3, durationMs: 4000, reviewedAt: NOW }),
    );
    expect(await service.grade("u1", ID(3), { rating: 3 })).toBeNull();
  });

  it("undoes the last grade by restoring the logged state", async () => {
    const { service, reviews } = setup();
    expect(await service.undo("u1", ID(1))).toEqual({
      card_id: ID(1),
      state: "review",
      due: NOW.toISOString(),
      scheduled_days: 4,
      due_count: 7,
    });
    expect(reviews.undo).toHaveBeenCalledWith(ID(1), "log-1", expect.objectContaining({ state: "review" }));
    expect(await service.undo("u1", ID(3))).toBeNull();
  });

  it("adds the known hint to a mature card only", async () => {
    const mature = { ...card("Hund"), state: "review" as const, scheduledDays: 30 };
    const { service, reviews } = setup([mature], 5);
    expect((await service.queue("u1", 20))!.cards[0]!.known_hint).toEqual({ streak: 5 });
    expect(reviews.streaks).toHaveBeenCalledWith("u1", [ID(1)]);
    expect((await setup([mature], 3).service.queue("u1", 20))!.cards[0]!.known_hint).toBeNull();
    expect((await setup([card("Hund")], 9).service.queue("u1", 20))!.cards[0]!.known_hint).toBeNull();
  });

  it("snoozes the hint for 3 more right answers, or answers null when there is no hint", async () => {
    const { service, reviews } = setup([], 6);
    expect(await service.snoozeKnownHint("u1", ID(1))).toEqual({ known_hint_after: 9 });
    expect(reviews.snoozeKnownHint).toHaveBeenCalledWith("u1", ID(1), 9);
    expect(await service.snoozeKnownHint("u1", ID(3))).toBeNull();
    expect(await setup([], 2).service.snoozeKnownHint("u1", ID(1))).toBeNull();
  });
});
