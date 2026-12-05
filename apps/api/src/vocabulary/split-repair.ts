import type { NearbyLine } from "../dictionary/word-lookup.repository";
import { splitPartner } from "../dictionary/word-save.service";
import { vocabularyLemma } from "../processing/index/lemma-counts";

export interface SplitRepair {
  lineId: string;
  nextLineId: string;
  startMs: number;
  endMs: number;
  sentence: string;
  translation: string | null;
}

export function planSplitRepair(lemma: string, line: NearbyLine, neighbours: readonly NearbyLine[]): SplitRepair | null {
  const parts = line.words.filter((w) => vocabularyLemma(w) === lemma);
  if (parts.length === 0) return null;
  const partners = parts.map((w) => splitPartner(w, neighbours));
  if (partners.some((p) => p === null)) return null;
  const partner = partners[0]!;
  if (partners.some((p) => p!.lineId !== partner.lineId)) return null;
  const [first, second] = partner.index < line.index ? [partner, line] : [line, partner];
  return {
    lineId: first.lineId,
    nextLineId: second.lineId,
    startMs: first.startMs,
    endMs: second.endMs,
    sentence: `${first.text} ${second.text}`,
    translation: first.translation && second.translation ? `${first.translation} ${second.translation}` : null,
  };
}
