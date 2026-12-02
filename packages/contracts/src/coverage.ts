import { z } from "zod";
import type { PackWord, WordStatus } from "./words.js";

export const RANK_BAND_STEPS = [
  { upTo: 4_000, size: 500 },
  { upTo: 8_000, size: 1_000 },
  { upTo: 16_000, size: 2_000 },
] as const;

export function rankBandOf(rank: number): { from: number; to: number | null } {
  let start = 0;
  for (const { upTo, size } of RANK_BAND_STEPS) {
    if (rank <= upTo) {
      const from = start + Math.floor((rank - start - 1) / size) * size + 1;
      return { from, to: from + size - 1 };
    }
    start = upTo;
  }
  return { from: start + 1, to: null };
}

export const Coverage = z.object({
  known: z.number().int().nonnegative(),
  learning: z.number().int().nonnegative(),
  unknown: z.number().int().nonnegative(),
});

export type Coverage = z.infer<typeof Coverage>;

export type CoverageGroup = keyof Coverage;

export function coverageGroup(status: WordStatus): CoverageGroup {
  if (status === "known" || status === "ignored") return "known";
  return status;
}

export function coverageOf(words: readonly Pick<PackWord, "count" | "status">[]): Coverage {
  const coverage: Coverage = { known: 0, learning: 0, unknown: 0 };
  for (const word of words) coverage[coverageGroup(word.status)] += word.count;
  return coverage;
}

export function knownPercent(coverage: Coverage): number | null {
  const total = coverage.known + coverage.learning + coverage.unknown;
  return total === 0 ? null : Math.round((coverage.known / total) * 100);
}

export interface RankBand<W> {
  from: number | null;
  to: number | null;
  words: W[];
}

export function rankBands<W extends Pick<PackWord, "rank" | "count" | "lemma">>(words: readonly W[]): RankBand<W>[] {
  const bands = new Map<number, RankBand<W>>();
  const unranked: W[] = [];
  for (const word of words) {
    if (word.rank === null) unranked.push(word);
    else {
      const { from, to } = rankBandOf(word.rank);
      const band = bands.get(from) ?? { from, to, words: [] };
      band.words.push(word);
      bands.set(from, band);
    }
  }
  const byUse = (a: W, b: W) => b.count - a.count || a.lemma.localeCompare(b.lemma);
  const out = [...bands.values()].sort((a, b) => a.from! - b.from!);
  for (const band of out) band.words.sort(byUse);
  if (unranked.length > 0) out.push({ from: null, to: null, words: unranked.sort(byUse) });
  return out;
}
