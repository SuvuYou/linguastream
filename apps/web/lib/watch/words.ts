import type { Line, WordStatus } from "@linguastream/contracts";

export const STATUS_CYCLE: readonly WordStatus[] = ["unknown", "learning", "known", "ignored"];

export const STATUS_LABELS: Record<WordStatus, string> = {
  unknown: "Unknown",
  learning: "Learning",
  known: "Known",
  ignored: "Ignore",
};

export const WORTH_LEARNING_RANK = 5000;

export type WordStatuses = ReadonlyMap<string, WordStatus>;

export interface WordTarget {
  index: number;
  i: number;
  lemma: string;
}

const RIGHT_CLICK_CYCLE: readonly WordStatus[] = ["unknown", "learning", "known"];

export function nextStatus(status: WordStatus): WordStatus {
  return RIGHT_CLICK_CYCLE[(RIGHT_CLICK_CYCLE.indexOf(status) + 1) % RIGHT_CLICK_CYCLE.length]!;
}

export function statusOf(statuses: WordStatuses | undefined, lemma: string | null): WordStatus | null {
  if (!lemma || !statuses) return null;
  return statuses.get(lemma) ?? "unknown";
}

export function isWorthLearning(rank: number | null, status: WordStatus): boolean {
  return rank !== null && rank <= WORTH_LEARNING_RANK && (status === "unknown" || status === "learning");
}

export type RankLook = "worth" | "known" | "rare";

export function rankLook(rank: number, status: WordStatus | null): RankLook {
  if (status === "known") return "known";
  return status !== null && isWorthLearning(rank, status) ? "worth" : "rare";
}

const EDGES = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;

export function splitToken(text: string): { before: string; core: string; after: string } {
  const [, before = "", core = "", after = ""] = EDGES.exec(text) ?? [];
  return core ? { before, core, after } : { before: "", core: text, after: "" };
}

export interface WordRange {
  start: number;
  end: number;
  n: number;
  lemma: string | null;
  text: string;
}

/** Where each word's letters sit in `line.text`, punctuation around it left out. */
export function wordRanges(line: Line): WordRange[] {
  const ranges: WordRange[] = [];
  let cursor = 0;
  line.words.forEach((word, n) => {
    const at = line.text.indexOf(word.text, cursor);
    if (at === -1) return;
    cursor = at + word.text.length;
    const { before, core } = splitToken(word.text);
    ranges.push({ start: at + before.length, end: at + before.length + core.length, n, lemma: word.lemma, text: core });
  });
  return ranges;
}

