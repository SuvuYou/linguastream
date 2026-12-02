import {
  HAS_LETTER,
  NO_LEMMA_POS,
  type StoredLine,
  type StoredWord,
} from "../analyse/analyse";

export type LemmaChanges = Map<string, Set<string>>;

export interface LemmaMove {
  from: string;
  to: string;
}

const counted = (
  word: StoredWord | undefined,
): word is StoredWord & { lemma: string } =>
  !!word?.lemma &&
  !!word.pos &&
  !NO_LEMMA_POS.has(word.pos) &&
  HAS_LETTER.test(word.lemma);

export function collectChanges(
  before: StoredLine[],
  after: StoredLine[],
  changes: LemmaChanges,
): void {
  const afterByI = new Map(
    after.flatMap((line) => line.words).map((word) => [word.i, word]),
  );
  for (const old of before.flatMap((line) => line.words)) {
    if (!counted(old)) continue;
    const now = afterByI.get(old.particle_of ?? old.i);
    if (!counted(now) || now.lemma === old.lemma) continue;
    changes.set(
      old.lemma,
      (changes.get(old.lemma) ?? new Set()).add(now.lemma),
    );
  }
}

export function planMoves(
  changes: LemmaChanges,
  stillUsed: Set<string>,
): LemmaMove[] {
  return [...changes]
    .filter(([from, to]) => to.size === 1 && !stillUsed.has(from))
    .map(([from, to]) => ({ from, to: [...to][0]! }));
}
