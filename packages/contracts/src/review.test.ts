import { describe, expect, it } from "vitest";
import {
  KnownHintSnoozed,
  ReviewCard,
  ReviewGrade,
  gradeReviewRoute,
  getReviewQueueRoute,
  snoozeKnownHintRoute,
  undoReviewRoute,
} from "./review.js";

const ID = "0190f3c2-7d1a-7c00-8a00-000000000001";
const AT = "2026-12-01T10:00:00.000Z";

describe("review contracts", () => {
  it("reads the queue with a limit of 20 by default, at most 50", () => {
    expect([getReviewQueueRoute.method, getReviewQueueRoute.path]).toEqual(["GET", "/api/review/queue"]);
    expect(getReviewQueueRoute.query!.parse({})).toEqual({ limit: 20 });
    expect(getReviewQueueRoute.query!.parse({ limit: "5" })).toEqual({ limit: 5 });
    expect(getReviewQueueRoute.query!.safeParse({ limit: "51" }).success).toBe(false);
  });

  it("grades a card with a rating from 1 to 4", () => {
    expect([gradeReviewRoute.method, gradeReviewRoute.path]).toEqual(["POST", "/api/review/cards/:cardId/grade"]);
    expect(ReviewGrade.parse({ rating: 3, duration_ms: 4200 })).toEqual({ rating: 3, duration_ms: 4200 });
    expect(ReviewGrade.safeParse({ rating: 5 }).success).toBe(false);
    expect(ReviewGrade.safeParse({ rating: 0 }).success).toBe(false);
  });

  it("undoes the last grade of a card with POST", () => {
    expect([undoReviewRoute.method, undoReviewRoute.path]).toEqual(["POST", "/api/review/cards/:cardId/undo"]);
    expect(undoReviewRoute.params!.safeParse({ cardId: "nope" }).success).toBe(false);
  });

  it("accepts a card without connections", () => {
    const card = {
      card_id: ID,
      state: "new",
      due: AT,
      reps: 0,
      lapses: 0,
      word: { id: ID, language: "de", lemma: "Hund", status: "learning", own_translation: null, sense_translations: [], note: null },
      native_language: "uk",
      front: null,
      connections: 0,
      gloss: "собака",
      gloss_language: "uk",
      entries: [],
      ai: null,
      next: { again: AT, hard: AT, good: AT, easy: AT },
      known_hint: null,
    };
    expect(ReviewCard.parse(card)).toEqual(card);
    expect(ReviewCard.parse({ ...card, known_hint: { streak: 6 } }).known_hint).toEqual({ streak: 6 });
    expect(ReviewCard.safeParse({ ...card, known_hint: { streak: 0 } }).success).toBe(false);
  });

  it("snoozes the known hint of a card with POST", () => {
    expect([snoozeKnownHintRoute.method, snoozeKnownHintRoute.path]).toEqual(["POST", "/api/review/cards/:cardId/known-hint/snooze"]);
    expect(snoozeKnownHintRoute.params!.safeParse({ cardId: "nope" }).success).toBe(false);
    expect(KnownHintSnoozed.parse({ known_hint_after: 9 })).toEqual({ known_hint_after: 9 });
  });
});
