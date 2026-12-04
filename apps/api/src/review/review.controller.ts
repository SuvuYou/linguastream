import { BadRequestException, Controller, Get, HttpCode, Inject, NotFoundException, Post } from "@nestjs/common";
import {
  getReviewQueueRoute,
  getReviewUpcomingRoute,
  UPCOMING_MAX_DAYS,
  gradeReviewRoute,
  snoozeKnownHintRoute,
  undoReviewRoute,
  type ApiError,
  type KnownHintSnoozed,
  type RequestBody,
  type RequestParams,
  type RequestQuery,
  type ReviewGraded,
  type ReviewQueue,
  type ReviewUpcoming,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams, ValidQuery } from "../http/valid-input.decorators";
import { ReviewService } from "./review.service";

@Controller("review")
export class ReviewController {
  constructor(@Inject(ReviewService) private readonly reviews: ReviewService) {}

  @Get("queue")
  async queue(
    @CurrentUser() user: AuthUser,
    @ValidQuery(getReviewQueueRoute) query: RequestQuery<typeof getReviewQueueRoute>,
  ): Promise<ReviewQueue> {
    const queue = await this.reviews.queue(user.id, query.limit, query.list);
    if (!queue) throw new NotFoundException({ error: "List not found" } satisfies ApiError);
    return queue;
  }

  @Get("upcoming")
  async upcoming(
    @CurrentUser() user: AuthUser,
    @ValidQuery(getReviewUpcomingRoute) query: RequestQuery<typeof getReviewUpcomingRoute>,
  ): Promise<ReviewUpcoming> {
    const upcoming = await this.reviews.upcoming(user.id, new Date(query.until), query.list);
    if (upcoming === "out-of-range")
      throw new BadRequestException({ error: `until must be in the next ${UPCOMING_MAX_DAYS} days` } satisfies ApiError);
    if (!upcoming) throw new NotFoundException({ error: "List not found" } satisfies ApiError);
    return upcoming;
  }

  @Post("cards/:cardId/grade")
  @HttpCode(200)
  async grade(
    @CurrentUser() user: AuthUser,
    @ValidParams(gradeReviewRoute) params: RequestParams<typeof gradeReviewRoute>,
    @ValidBody(gradeReviewRoute) body: RequestBody<typeof gradeReviewRoute>,
  ): Promise<ReviewGraded> {
    const graded = await this.reviews.grade(user.id, params.cardId, body);
    if (!graded) throw new NotFoundException({ error: "Card not found" } satisfies ApiError);
    return graded;
  }

  @Post("cards/:cardId/undo")
  @HttpCode(200)
  async undo(
    @CurrentUser() user: AuthUser,
    @ValidParams(undoReviewRoute) params: RequestParams<typeof undoReviewRoute>,
  ): Promise<ReviewGraded> {
    const undone = await this.reviews.undo(user.id, params.cardId);
    if (!undone) throw new NotFoundException({ error: "Nothing to undo" } satisfies ApiError);
    return undone;
  }

  @Post("cards/:cardId/known-hint/snooze")
  @HttpCode(200)
  async snoozeKnownHint(
    @CurrentUser() user: AuthUser,
    @ValidParams(snoozeKnownHintRoute) params: RequestParams<typeof snoozeKnownHintRoute>,
  ): Promise<KnownHintSnoozed> {
    const snoozed = await this.reviews.snoozeKnownHint(user.id, params.cardId);
    if (!snoozed) throw new NotFoundException({ error: "No hint to snooze" } satisfies ApiError);
    return snoozed;
  }
}
