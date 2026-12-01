import type { CardState, NextDue, ReviewRating } from "@linguastream/contracts";
import { fsrs, generatorParameters, Rating, type Card as FsrsCard, type FSRS, type Grade, type State } from "ts-fsrs";

export interface Schedule {
  due: Date;
  stability: number;
  difficulty: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: CardState;
  lastReview: Date | null;
}

const STATES: readonly CardState[] = ["new", "learning", "review", "relearning"];

export const DESIRED_RETENTION = 0.9;
export const MAXIMUM_INTERVAL_DAYS = 3650;

function toFsrs(schedule: Schedule): FsrsCard {
  return {
    due: schedule.due,
    stability: schedule.stability,
    difficulty: schedule.difficulty,
    scheduled_days: schedule.scheduledDays,
    learning_steps: schedule.learningSteps,
    reps: schedule.reps,
    lapses: schedule.lapses,
    state: STATES.indexOf(schedule.state) as State,
    last_review: schedule.lastReview ?? undefined,
  };
}

function fromFsrs(card: FsrsCard): Schedule {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: STATES[card.state]!,
    lastReview: card.last_review ?? null,
  };
}

export class ReviewScheduler {
  private readonly engine: FSRS;

  constructor(fuzz = true) {
    this.engine = fsrs(
      generatorParameters({
        request_retention: DESIRED_RETENTION,
        maximum_interval: MAXIMUM_INTERVAL_DAYS,
        enable_fuzz: fuzz,
      }),
    );
  }

  next(schedule: Schedule, now: Date, rating: ReviewRating): Schedule {
    return fromFsrs(this.engine.next(toFsrs(schedule), now, rating as Grade).card);
  }

  preview(schedule: Schedule, now: Date): NextDue {
    const outcomes = this.engine.repeat(toFsrs(schedule), now);
    const due = (rating: Grade) => outcomes[rating].card.due.toISOString();
    return {
      again: due(Rating.Again),
      hard: due(Rating.Hard),
      good: due(Rating.Good),
      easy: due(Rating.Easy),
    };
  }
}
