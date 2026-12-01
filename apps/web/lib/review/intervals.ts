import type { NextDue, ReviewRating } from "@linguastream/contracts";

export const RATINGS: readonly { rating: ReviewRating; key: keyof NextDue; label: string }[] = [
  { rating: 1, key: "again", label: "Again" },
  { rating: 2, key: "hard", label: "Hard" },
  { rating: 3, key: "good", label: "Good" },
  { rating: 4, key: "easy", label: "Easy" },
];

export function formatInterval(due: string, now: Date): string {
  const minutes = Math.round((new Date(due).getTime() - now.getTime()) / 60_000);
  if (minutes < 1) return "<1 min";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 31) return days === 1 ? "1 day" : `${days} days`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} mo`;
  const years = Math.round((days / 365) * 10) / 10;
  return `${years} y`;
}

export type Direction = "word" | "meaning";

const KEY = "review-direction";

export function readDirection(): Direction {
  try {
    return window.localStorage.getItem(KEY) === "meaning" ? "meaning" : "word";
  } catch {
    return "word";
  }
}

export function writeDirection(direction: Direction) {
  try {
    window.localStorage.setItem(KEY, direction);
  } catch {
    return;
  } finally {
    window.dispatchEvent(new Event(KEY));
  }
}

export function subscribeDirection(onChange: () => void) {
  window.addEventListener(KEY, onChange);
  return () => window.removeEventListener(KEY, onChange);
}
