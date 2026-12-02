import { z } from "zod";
import type { PackWord, WordStatus } from "./words.js";

export const RANK_BAND_SIZE = 500;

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

export function coverageOf(words: Pick<PackWord, "count" | "status">[]): Coverage {
  const coverage: Coverage = { known: 0, learning: 0, unknown: 0 };
  for (const word of words) coverage[coverageGroup(word.status)] += word.count;
  return coverage;
}

export interface RankBand<W> {
  from: number | null;
  to: number | null;
  words: W[];
}

export function rankBands<W extends Pick<PackWord, "rank" | "count" | "lemma">>(words: W[]): RankBand<W>[] {
  const bands = new Map<number, W[]>();
  const unranked: W[] = [];
  for (const word of words) {
    if (word.rank === null) unranked.push(word);
    else {
      const band = Math.floor((word.rank - 1) / RANK_BAND_SIZE);
      bands.set(band, [...(bands.get(band) ?? []), word]);
    }
  }
  const byUse = (a: W, b: W) => b.count - a.count || a.lemma.localeCompare(b.lemma);
  const out: RankBand<W>[] = [...bands]
    .sort(([a], [b]) => a - b)
    .map(([band, list]) => ({ from: band * RANK_BAND_SIZE + 1, to: (band + 1) * RANK_BAND_SIZE, words: list.sort(byUse) }));
  if (unranked.length > 0) out.push({ from: null, to: null, words: unranked.sort(byUse) });
  return out;
}
