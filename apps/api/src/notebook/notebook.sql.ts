import type { NotebookSort, WordStatus } from "@linguastream/contracts";
import { Prisma } from "@linguastream/db";

export interface NotebookFilters {
  userId: string;
  status?: WordStatus;
  video?: string;
  list?: string;
  saved?: "yes" | "no";
  q?: string;
  from?: string;
  to?: string;
}

export interface NotebookPageInput extends NotebookFilters {
  sort: NotebookSort;
  limit: number;
  offset: number;
}

export interface NotebookRow {
  id: string;
  rank: number | null;
  total: number;
}

const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

function vocabulary({ userId, video, list, saved, q, from, to }: NotebookFilters) {
  const conditions = [
    Prisma.sql`w.user_id = ${userId}::uuid`,
    Prisma.sql`w.added_at IS NOT NULL`,
    Prisma.sql`w.language = (SELECT learning_language FROM users WHERE id = ${userId}::uuid)`,
  ];
  if (video)
    conditions.push(
      Prisma.sql`EXISTS (SELECT 1 FROM connections c WHERE c.word_id = w.id AND c.video_id = ${video}::uuid)`,
    );
  if (list)
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM deck_words dw JOIN decks d ON d.id = dw.deck_id
      WHERE dw.word_id = w.id AND dw.deck_id = ${list}::uuid AND d.user_id = ${userId}::uuid)`);
  if (saved)
    conditions.push(
      saved === "yes"
        ? Prisma.sql`EXISTS (SELECT 1 FROM connections c WHERE c.word_id = w.id)`
        : Prisma.sql`NOT EXISTS (SELECT 1 FROM connections c WHERE c.word_id = w.id)`,
    );
  if (q) {
    const pattern = likePattern(q);
    conditions.push(
      Prisma.sql`(w.lemma ILIKE ${pattern} OR w.own_translation ILIKE ${pattern} OR w.note ILIKE ${pattern})`,
    );
  }
  if (from) conditions.push(Prisma.sql`w.added_at >= ${from}::date`);
  if (to) conditions.push(Prisma.sql`w.added_at < ${to}::date + 1`);
  return Prisma.sql`
    SELECT w.id, w.lemma, w.status, w.added_at, lf.rank
    FROM vocabulary_words w
    LEFT JOIN lemma_frequencies lf ON lf.language = w.language AND lf.word = w.lemma
    WHERE ${Prisma.join(conditions, " AND ")}`;
}

const ORDER: Record<NotebookSort, Prisma.Sql> = {
  newest: Prisma.sql`added_at DESC, lemma COLLATE "de-x-icu", lemma, id`,
  frequent: Prisma.sql`rank ASC NULLS LAST, lemma COLLATE "de-x-icu", lemma, id`,
  az: Prisma.sql`lemma COLLATE "de-x-icu", lemma, id`,
};

export function notebookPage(input: NotebookPageInput) {
  return Prisma.sql`
    WITH base AS (${vocabulary(input)})
    SELECT id, rank, COUNT(*) OVER ()::int AS total
    FROM base
    ${input.status ? Prisma.sql`WHERE status = ${input.status}::word_status` : Prisma.empty}
    ORDER BY ${ORDER[input.sort]}
    LIMIT ${input.limit} OFFSET ${input.offset}`;
}

export function notebookCounts(filters: NotebookFilters) {
  return Prisma.sql`
    WITH base AS (${vocabulary({ ...filters, status: undefined })})
    SELECT status::text AS status, COUNT(*)::int AS count FROM base GROUP BY status`;
}
