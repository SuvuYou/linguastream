import { Prisma } from "@linguastream/db";

export function coverageByVideo(userId: string, videoIds: string[]) {
  return Prisma.sql`
    SELECT c.video_id AS "videoId", COALESCE(w.status::text, 'unknown') AS status, SUM(c.count)::int AS uses
    FROM video_lemma_counts c
    JOIN videos v ON v.id = c.video_id
    LEFT JOIN vocabulary_words w ON w.user_id = v.user_id AND w.language = v.language AND w.lemma = c.lemma
    WHERE v.user_id = ${userId}::uuid AND c.video_id = ANY(${videoIds}::uuid[])
    GROUP BY 1, 2`;
}
