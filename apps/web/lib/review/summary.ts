import type { ReviewCard, ReviewRating } from "@linguastream/contracts";

export interface SessionAnswer {
  card: ReviewCard;
  rating: ReviewRating;
  durationMs: number;
}

export function formatDuration(ms: number): string {
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "< 1 min";
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest ? `${Math.floor(minutes / 60)} h ${rest} min` : `${minutes / 60} h`;
}

export function endOfTomorrow(now: Date): Date {
  const end = new Date(now);
  end.setDate(end.getDate() + 2);
  end.setHours(0, 0, 0, 0);
  return new Date(end.getTime() - 1);
}

export function missedCards(answers: readonly SessionAnswer[]): ReviewCard[] {
  const seen = new Set<string>();
  return answers.flatMap(({ card, rating }) => {
    if (rating !== 1 || seen.has(card.card_id)) return [];
    seen.add(card.card_id);
    return [card];
  });
}

export const timeSpent = (answers: readonly SessionAnswer[]) => answers.reduce((sum, a) => sum + a.durationMs, 0);

export const ratingCounts = (answers: readonly SessionAnswer[]) => ([1, 2, 3, 4] as const).map((rating) => answers.filter((a) => a.rating === rating).length);
