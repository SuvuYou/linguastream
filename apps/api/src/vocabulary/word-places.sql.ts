import { Prisma } from "@linguastream/db";
import { newestTracks } from "../search/search.sql";

export interface LineHitRow {
  videoId: string;
  lineId: string;
  startMs: number;
  text: string;
}

export function lineHits(userId: string, lemma: string) {
  return Prisma.sql`
    WITH newest AS (${newestTracks(userId)})
    SELECT n.video_id AS "videoId", l.id AS "lineId", l.start_ms AS "startMs", l.text
    FROM lines l JOIN newest n ON n.id = l.track_id
    WHERE l.lemmas && ARRAY[${lemma}]::text[]
      AND EXISTS (
        SELECT 1 FROM jsonb_array_elements(l.words) AS w
        WHERE w->>'lemma' = ${lemma} AND NOT (w ? 'particle_of')
      )
    ORDER BY n.video_id, l.start_ms`;
}

export interface PlaceLineRow {
  id: string;
  index: number;
  startMs: number;
  endMs: number;
  text: string;
  words: unknown;
  translation: string | null;
}

export function placeLines(userId: string, lineIds: string[], nativeLanguage: string) {
  return Prisma.sql`
    SELECT l.id, l.index, l.start_ms AS "startMs", l.end_ms AS "endMs", l.text, l.words, lt.text AS translation
    FROM lines l
    JOIN tracks t ON t.id = l.track_id
    JOIN videos v ON v.id = t.video_id AND v.user_id = ${userId}::uuid
    LEFT JOIN track_translations tt ON tt.track_id = l.track_id AND tt.language = ${nativeLanguage} AND tt.status = 'ready'
    LEFT JOIN line_translations lt ON lt.translation_id = tt.id AND lt.line_id = l.id
    WHERE l.id = ANY(${lineIds}::uuid[])`;
}
