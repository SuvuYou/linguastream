import type { WordConnection, WordConnectionVideo } from "@linguastream/contracts";

export interface Selected {
  video: WordConnectionVideo;
  place: WordConnection;
}

export const placeKey = (video: WordConnectionVideo, place: WordConnection) =>
  `${video.video_id ?? "removed"}|${place.id}`;

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function meaningCounts(places: readonly WordConnection[]): [string, number][] {
  const counts = new Map<string, number>();
  for (const place of places) {
    const gloss = place.meaning?.gloss;
    if (gloss) counts.set(gloss, (counts.get(gloss) ?? 0) + 1);
  }
  return [...counts].sort(([a, x], [b, y]) => y - x || a.localeCompare(b));
}
