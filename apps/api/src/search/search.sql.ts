import type { SearchScope } from "@linguastream/contracts";
import { Prisma } from "@linguastream/db";

export const MARK_START = "\u0001";
export const MARK_END = "\u0002";

const HEADLINE_OPTIONS = `StartSel=${MARK_START}, StopSel=${MARK_END}, HighlightAll=true`;

export interface SearchInput {
  userId: string;
  query: string;
  lemmas: string[] | null;
  exact: boolean;
  scope: SearchScope;
  limit: number;
  offset: number;
}

export interface SearchRow {
  lineId: string;
  videoId: string;
  youtubeVideoId: string;
  videoTitle: string;
  lineIndex: number;
  startMs: number;
  endMs: number;
  text: string;
  words: unknown;
  translation: string | null;
  kind: number;
  headline: string | null;
  translationHeadline: string | null;
  total: number;
}

function newestTracks(userId: string) {
  return Prisma.sql`
      SELECT DISTINCT ON (t.video_id) t.id, t.video_id
      FROM tracks t JOIN videos v ON v.id = t.video_id
      WHERE v.user_id = ${userId}::uuid AND t.status = 'ready'
      ORDER BY t.video_id, t.created_at DESC`;
}

export interface LemmaFormRow {
  lemma: string;
  text: string;
  uses: number;
}

export function lemmaForms(userId: string, lemmas: string[]) {
  return Prisma.sql`
    WITH newest AS (${newestTracks(userId)})
    SELECT w->>'lemma' AS lemma, w->>'text' AS text, COUNT(*)::int AS uses
    FROM lines l
    JOIN newest n ON n.id = l.track_id
    CROSS JOIN LATERAL jsonb_array_elements(l.words) AS w
    WHERE l.lemmas && ${lemmas}::text[] AND w->>'lemma' = ANY(${lemmas}::text[]) AND NOT (w ? 'particle_of')
    GROUP BY 1, 2`;
}

export function searchLines({ userId, query, lemmas, exact, scope, limit, offset }: SearchInput) {
  const german = exact
    ? Prisma.sql`
      SELECT l.id, ${Prisma.raw(/\s/.test(query.trim()) ? "1" : "0")} AS kind FROM lines l JOIN newest n ON n.id = l.track_id
      WHERE l.search_vector @@ phraseto_tsquery('german_all', ${query})
        AND to_tsvector('simple', l.text) @@ phraseto_tsquery('simple', ${query})`
    : lemmas
    ? Prisma.sql`
      SELECT l.id, 0 AS kind FROM lines l JOIN newest n ON n.id = l.track_id
      WHERE l.lemmas && ${lemmas}::text[]`
    : Prisma.sql`
      SELECT l.id, 1 AS kind FROM lines l JOIN newest n ON n.id = l.track_id
      WHERE l.search_vector @@ phraseto_tsquery('german_all', ${query})
      UNION ALL
      SELECT l.id, 2 AS kind FROM lines l JOIN newest n ON n.id = l.track_id
      WHERE l.search_vector @@ plainto_tsquery('german_all', ${query})`;
  const translated = Prisma.sql`
      SELECT l.id, 3 AS kind FROM native nt JOIN lines l ON l.id = nt.line_id
      WHERE nt.search_vector @@ ${exact ? Prisma.sql`phraseto_tsquery('simple', ${query})` : Prisma.sql`plainto_tsquery('simple', ${query})`}`;
  return Prisma.sql`
    WITH me AS (SELECT native_language FROM users WHERE id = ${userId}::uuid),
    newest AS (${newestTracks(userId)}),
    native AS (
      SELECT lt.line_id, lt.text, lt.search_vector
      FROM line_translations lt
      JOIN track_translations tt ON tt.id = lt.translation_id
      JOIN newest n ON n.id = tt.track_id
      WHERE tt.status = 'ready' AND tt.language = (SELECT native_language FROM me)
    ),
    hits AS (
      ${Prisma.join(
        [
          ...(scope === "translation" ? [] : [german]),
          ...(scope === "original" ? [] : [translated]),
        ],
        " UNION ALL ",
      )}
    ),
    best AS (SELECT id, MIN(kind) AS kind FROM hits GROUP BY id),
    page AS (
      SELECT b.id, b.kind, COUNT(*) OVER () AS total
      FROM best b JOIN lines l ON l.id = b.id JOIN tracks t ON t.id = l.track_id JOIN videos v ON v.id = t.video_id
      ORDER BY b.kind, v.created_at DESC, v.id, l.start_ms
      LIMIT ${limit} OFFSET ${offset}
    )
    SELECT
      l.id AS "lineId", v.id AS "videoId", v.youtube_video_id AS "youtubeVideoId", v.title AS "videoTitle",
      l.index AS "lineIndex", l.start_ms AS "startMs", l.end_ms AS "endMs", l.text, l.words,
      nt.text AS translation, p.kind::int AS kind,
      CASE WHEN p.kind IN (1, 2)
        THEN ts_headline('german_all', l.text, plainto_tsquery('german_all', ${query}), ${HEADLINE_OPTIONS}) END AS headline,
      CASE WHEN p.kind = 3
        THEN ts_headline('simple', nt.text, plainto_tsquery('simple', ${query}), ${HEADLINE_OPTIONS}) END AS "translationHeadline",
      p.total::int AS total
    FROM page p
    JOIN lines l ON l.id = p.id
    JOIN tracks t ON t.id = l.track_id
    JOIN videos v ON v.id = t.video_id
    LEFT JOIN native nt ON nt.line_id = l.id
    ORDER BY p.kind, v.created_at DESC, v.id, l.start_ms`;
}

export function lemmasOfForm(language: string, form: string) {
  return Prisma.sql`
    SELECT DISTINCT lemma FROM dictionary_forms WHERE language = ${language} AND form_lower = lower(${form})`;
}

export function savedLemmas(userId: string, lineIds: string[]) {
  return Prisma.sql`
    SELECT DISTINCT c.line_id AS "lineId", w.lemma
    FROM connections c JOIN vocabulary_words w ON w.id = c.word_id
    WHERE w.user_id = ${userId}::uuid AND c.line_id = ANY(${lineIds}::uuid[])`;
}
