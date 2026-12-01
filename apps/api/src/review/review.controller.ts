import { Controller, Get, HttpCode, Inject, NotFoundException, Post } from "@nestjs/common";
import {
  getReviewQueueRoute,
  gradeReviewRoute,
  type ApiError,
  type RequestBody,
  type RequestParams,
  type RequestQuery,
  type ReviewGraded,
  type ReviewQueue,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams, ValidQuery } from "../http/valid-input.decorators";
import { ReviewService } from "./review.service";

@Controller("review")
export class ReviewController {
  constructor(@Inject(ReviewService) private readonly reviews: ReviewService) {}

  @Get("queue")
  queue(
    @CurrentUser() user: AuthUser,
    @ValidQuery(getReviewQueueRoute) query: RequestQuery<typeof getReviewQueueRoute>,
  ): Promise<ReviewQueue> {
    return this.reviews.queue(user.id, query.limit);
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
}
