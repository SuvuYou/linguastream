import { getReviewQueueRoute, gradeReviewRoute, type ReviewGrade } from "@linguastream/contracts";
import { mockGrade, mockReviewQueue } from "../fixtures/review";
import { mockRoute } from "../mockRoute";

export const reviewHandlers = [
  mockRoute(getReviewQueueRoute, ({ url }) =>
    mockReviewQueue(Number(url.searchParams.get("limit") ?? 20)),
  ),
  mockRoute(gradeReviewRoute, ({ params, body }) => mockGrade(params.cardId!, (body as ReviewGrade).rating)),
];
