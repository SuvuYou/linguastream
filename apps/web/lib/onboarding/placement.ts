import type { PlacementBand, PreviewWord } from "@linguastream/contracts";

export type RowState = "known" | "chosen" | "above";

export function rowState(band: PlacementBand, chosen: number): RowState {
  if (band.to_rank === chosen) return "chosen";
  return band.to_rank < chosen ? "known" : "above";
}

export function isUnknownAt(word: PreviewWord, chosen: number): boolean {
  return word.rank !== null && word.rank > chosen;
}

export function coverageAt(bands: PlacementBand[], chosen: number): number {
  return bands.find((band) => band.to_rank === chosen)?.coverage ?? 0;
}

const NARROW_NBSP = " ";

export function formatCount(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NARROW_NBSP);
}

export function formatRange(band: PlacementBand): string {
  return band.from_rank === 1
    ? `Top ${formatCount(band.to_rank)}`
    : `${formatCount(band.from_rank)} – ${formatCount(band.to_rank)}`;
}
