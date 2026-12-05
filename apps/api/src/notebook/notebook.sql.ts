import type { GrammarGender, GrammarPos, NotebookSort, VerbFeature, WordStatus } from "@linguastream/contracts";
import { Prisma } from "@linguastream/db";
import { NOUN_POS } from "../dictionary/word-pack";

export interface NotebookFilters {
  userId: string;
  status?: WordStatus;
  video?: string;
  list?: string;
  saved?: "yes" | "no";
  q?: string;
  from?: string;
  to?: string;
  pos?: GrammarPos;
  gender?: GrammarGender;
  verb?: VerbFeature;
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

const MAIN_POS = ["noun", "verb", "adj", "adv"];

const VERB_FLAG: Record<VerbFeature, string> = { separable: "separable", reflexive: "reflexive", sein: "aux-sein" };

function posCondition(column: Prisma.Sql, pos: GrammarPos) {
  return pos === "other"
    ? Prisma.sql`(${column} IS NULL OR ${column} <> ALL(${MAIN_POS}::text[]))`
    : Prisma.sql`${column} = ${pos}`;
}

function usableEntry(alias: string): Prisma.Sql {
  const de = Prisma.raw(alias);
  return Prisma.sql`${de}.language = w.language AND ${de}.word_lower = lower(w.lemma) AND (
      ${de}.word = w.lemma
      OR (
        NOT EXISTS (SELECT 1 FROM dictionary_entries dc WHERE dc.language = w.language AND dc.word = w.lemma)
        AND NOT (w.lemma ~ '^[[:lower:]]' AND ${de}.pos = ANY(${NOUN_POS}::text[]))
      ))`;
}

function grammar({ pos, gender, verb }: NotebookFilters): Prisma.Sql | null {
  if (!pos && !gender && !verb) return null;
  const entry: Prisma.Sql[] = [usableEntry("de")];
  const ai: Prisma.Sql[] = [Prisma.sql`a.language = w.language`, Prisma.sql`a.lemma = w.lemma`];
  if (pos) {
    entry.push(posCondition(Prisma.sql`de.pos`, pos));
    ai.push(posCondition(Prisma.sql`a.pos`, pos));
  }
  if (gender) {
    entry.push(Prisma.sql`de.gender = ${gender}`);
    ai.push(Prisma.sql`a.gender = ${gender}`);
  }
  if (verb) {
    entry.push(Prisma.sql`de.pos = 'verb'`, Prisma.sql`${VERB_FLAG[verb]} = ANY(de.flags)`);
    ai.push(Prisma.sql`FALSE`);
  }
  return Prisma.sql`(
    EXISTS (SELECT 1 FROM dictionary_entries de WHERE ${Prisma.join(entry, " AND ")})
    OR (
      NOT EXISTS (SELECT 1 FROM dictionary_entries dx WHERE ${usableEntry("dx")})
      AND EXISTS (SELECT 1 FROM ai_word_entries a WHERE ${Prisma.join(ai, " AND ")})
    ))`;
}

function vocabulary(filters: NotebookFilters) {
  const { userId, video, list, saved, q, from, to } = filters;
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
  const grammatical = grammar(filters);
  if (grammatical) conditions.push(grammatical);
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
