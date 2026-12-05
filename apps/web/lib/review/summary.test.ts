import type { ReviewCard } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { endOfTomorrow, formatDuration, missedCards, ratingCounts, timeSpent, type SessionAnswer } from "./summary";

const card = (id: string) => ({ card_id: id }) as ReviewCard;

describe("session summary", () => {
  it("formats the time spent", () => {
    expect(formatDuration(0)).toBe("< 1 min");
    expect(formatDuration(29_000)).toBe("< 1 min");
    expect(formatDuration(9 * 60_000 + 20_000)).toBe("9 min");
    expect(formatDuration(60 * 60_000)).toBe("1 h");
    expect(formatDuration(65 * 60_000)).toBe("1 h 5 min");
  });

  it("ends tomorrow at the last millisecond before midnight, local time", () => {
    const end = endOfTomorrow(new Date(2026, 11, 4, 17, 30));
    expect(end).toEqual(new Date(2026, 11, 5, 23, 59, 59, 999));
    expect(endOfTomorrow(new Date(2026, 11, 31, 0, 0))).toEqual(new Date(2027, 0, 1, 23, 59, 59, 999));
  });

  it("lists each card answered Again once, in answer order, and sums the answer times", () => {
    const answers: SessionAnswer[] = [
      { card: card("a"), rating: 3, durationMs: 4000 },
      { card: card("b"), rating: 1, durationMs: 6000 },
      { card: card("c"), rating: 1, durationMs: 1000 },
      { card: card("b"), rating: 1, durationMs: 2000 },
    ];
    expect(missedCards(answers).map((c) => c.card_id)).toEqual(["b", "c"]);
    expect(timeSpent(answers)).toBe(13_000);
    expect(ratingCounts(answers)).toEqual([3, 0, 1, 0]);
  });
});
