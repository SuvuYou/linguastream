import { Module } from "@nestjs/common";
import { DictionaryModule } from "../dictionary/dictionary.module";
import { ReviewController } from "./review.controller";
import { ReviewRepository } from "./review.repository";
import { CLOCK, RANDOM, ReviewService } from "./review.service";
import { ReviewScheduler } from "./scheduler";

@Module({
  imports: [DictionaryModule],
  controllers: [ReviewController],
  providers: [
    ReviewRepository,
    ReviewService,
    { provide: ReviewScheduler, useValue: new ReviewScheduler() },
    { provide: CLOCK, useValue: () => new Date() },
    { provide: RANDOM, useValue: Math.random },
  ],
})
export class ReviewModule {}
