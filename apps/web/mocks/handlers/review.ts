import {
  getReviewQueueRoute,
  getReviewUpcomingRoute,
  gradeReviewRoute,
  snoozeKnownHintRoute,
  undoReviewRoute,
  type ReviewGrade,
} from "@linguastream/contracts";
import { mockGrade, mockReviewQueue, mockSnoozeKnownHint, mockUndo, mockUpcoming } from "../fixtures/review";
import { mockRoute } from "../mockRoute";

export const reviewHandlers = [
  mockRoute(getReviewQueueRoute, ({ url }) =>
    mockReviewQueue(Number(url.searchParams.get("limit") ?? 20)),
  ),
  mockRoute(getReviewUpcomingRoute, () => mockUpcoming()),
  mockRoute(gradeReviewRoute, ({ params, body }) => mockGrade(params.cardId!, (body as ReviewGrade).rating)),
  mockRoute(undoReviewRoute, ({ params }) => mockUndo(params.cardId!)),
  mockRoute(snoozeKnownHintRoute, ({ params }) => mockSnoozeKnownHint(params.cardId!)),
];
