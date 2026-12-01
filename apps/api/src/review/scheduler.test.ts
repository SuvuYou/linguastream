import { describe, expect, it } from "vitest";
import { ReviewScheduler, type Schedule } from "./scheduler";

const NOW = new Date("2026-12-01T10:00:00Z");
const fresh: Schedule = {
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
const minutes = (from: Date, to: string | Date) => (new Date(to).getTime() - from.getTime()) / 60_000;

describe("ReviewScheduler", () => {
  const scheduler = new ReviewScheduler(false);

  it("moves a new card into learning steps and graduates it on Good", () => {
    const first = scheduler.next(fresh, NOW, 3);
    expect(first).toMatchObject({ state: "learning", reps: 1, lapses: 0, lastReview: NOW });
    expect(minutes(NOW, first.due)).toBe(10);
    const later = new Date(first.due);
    const second = scheduler.next(first, later, 3);
    expect(second.state).toBe("review");
    expect(second.scheduledDays).toBeGreaterThanOrEqual(1);
  });

  it("counts a lapse when a review card is forgotten", () => {
    const review = scheduler.next(scheduler.next(fresh, NOW, 4), NOW, 4);
    expect(review.state).toBe("review");
    const lapsed = scheduler.next(review, review.due, 1);
    expect(lapsed).toMatchObject({ state: "relearning", lapses: 1 });
  });

  it("previews the next due date for every rating, Again soonest and Easy latest", () => {
    const next = scheduler.preview(fresh, NOW);
    expect(minutes(NOW, next.again)).toBe(1);
    expect(minutes(NOW, next.good)).toBe(10);
    expect(new Date(next.easy).getTime()).toBeGreaterThan(new Date(next.good).getTime());
    expect(new Date(next.hard).getTime()).toBeLessThanOrEqual(new Date(next.good).getTime());
  });

  it("never schedules past the maximum interval", () => {
    let schedule = scheduler.next(fresh, NOW, 4);
    for (let i = 0; i < 30; i++) schedule = scheduler.next(schedule, schedule.due, 4);
    expect(schedule.scheduledDays).toBeLessThanOrEqual(3650);
  });
});
