import type { WordStatus } from "@linguastream/contracts";

export const KNOWN_HINT_STREAK = 4;
export const KNOWN_HINT_DAYS = 21;
export const KNOWN_HINT_SNOOZE = 3;

export interface KnownHintState {
  status: WordStatus;
  scheduledDays: number;
  knownHintAfter: number | null;
}

export function knownHint({ status, scheduledDays, knownHintAfter }: KnownHintState, streak: number): { streak: number } | null {
  if (status !== "unknown" && status !== "learning") return null;
  if (scheduledDays < KNOWN_HINT_DAYS) return null;
  if (streak < Math.max(KNOWN_HINT_STREAK, knownHintAfter ?? 0)) return null;
  return { streak };
}
