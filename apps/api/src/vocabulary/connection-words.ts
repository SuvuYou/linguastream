import type { StoredWord } from "../processing/analyse/analyse";

export const CONNECTION_LINES = {
  line: { select: { words: true } },
  nextLine: { select: { words: true } },
} as const;

export interface ConnectionLines {
  line?: { words: unknown } | null;
  nextLine?: { words: unknown } | null;
}

const wordsOf = (line: { words: unknown } | null | undefined) => (line?.words as StoredWord[] | null) ?? [];

export function connectionWords(row: ConnectionLines, { particles = false } = {}): StoredWord[] {
  const words = [...wordsOf(row.line), ...wordsOf(row.nextLine)];
  return particles ? words : words.filter((w) => w.particle_of === undefined);
}
