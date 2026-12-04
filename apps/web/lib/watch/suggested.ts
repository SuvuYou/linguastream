import type { PackWord } from "@linguastream/contracts";
import { WORTH_LEARNING_RANK } from "./words";

export const SUGGESTED_LIMIT = 8;

export function suggestedWords(words: readonly PackWord[], limit = SUGGESTED_LIMIT): PackWord[] {
  return words
    .filter((word) => word.status === "unknown" && word.rank !== null && word.rank <= WORTH_LEARNING_RANK)
    .sort((a, b) => b.count - a.count || a.rank! - b.rank!)
    .slice(0, limit);
}
