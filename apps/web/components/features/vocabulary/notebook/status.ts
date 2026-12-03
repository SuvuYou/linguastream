import type { WordStatus } from "@linguastream/contracts";
import { STATUS_LABELS } from "@/lib/watch/words";

export const STATUS_DOT: Record<WordStatus, string> = {
  unknown: "bg-unknown",
  learning: "bg-learning",
  known: "bg-known",
  ignored: "bg-ignored",
};

export const STATUS_TEXT: Record<WordStatus, string> = {
  unknown: "text-unknown",
  learning: "text-learning",
  known: "text-known",
  ignored: "text-text-2",
};

export const STATUS_TABS: [WordStatus | "all", string][] = [
  ["all", "All"],
  ["unknown", STATUS_LABELS.unknown],
  ["learning", STATUS_LABELS.learning],
  ["known", STATUS_LABELS.known],
  ["ignored", "Ignored"],
];
