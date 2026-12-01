import { ReviewCard } from "@linguastream/contracts";
import { describe, expect, it, beforeEach } from "vitest";
import { MOCK_REVIEW_CARDS, mockGrade, mockReviewQueue, mockUndo, resetMockReview } from "./review";

describe("review mocks", () => {
  beforeEach(resetMockReview);

  it("match the contract, including a card without connections", () => {
    for (const card of MOCK_REVIEW_CARDS) expect(ReviewCard.parse(card)).toEqual(card);
    expect(MOCK_REVIEW_CARDS.some((c) => c.front === null)).toBe(true);
  });

  it("take a graded card out of the queue unless it was Again", () => {
    const [first] = MOCK_REVIEW_CARDS;
    expect(mockGrade(first!.card_id, 1)).toMatchObject({ state: "relearning", due_count: 3 });
    expect(mockGrade(first!.card_id, 3)).toMatchObject({ due: first!.next.good, due_count: 2 });
    expect(mockReviewQueue(20).cards).toHaveLength(2);
    expect(mockGrade("missing", 3)).toBeUndefined();
    expect(mockUndo(first!.card_id)).toMatchObject({ due_count: 3 });
    expect(mockReviewQueue(20).cards[0]).toBe(first);
    expect(mockUndo("missing")).toBeUndefined();
  });
});
