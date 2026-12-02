import { Prisma } from "@linguastream/db";

export function bandSamples(language: string, fromRanks: number[], toRanks: number[], size: number) {
  return Prisma.sql`
    WITH bands AS (
      SELECT * FROM unnest(${fromRanks}::int[], ${toRanks}::int[]) AS b(from_rank, to_rank)
    ),
    eligible AS (
      SELECT b.to_rank, f.word, f.rank,
             row_number() OVER (PARTITION BY b.to_rank ORDER BY f.rank) - 1 AS n,
             count(*) OVER (PARTITION BY b.to_rank) AS total
      FROM lemma_frequencies f
      JOIN bands b ON f.rank BETWEEN b.from_rank AND b.to_rank
      WHERE f.language = ${language}
        AND EXISTS (
          SELECT 1 FROM dictionary_entries e
          WHERE e.language = f.language AND e.word = f.word AND e.pos <> 'name'
        )
    )
    SELECT to_rank, word FROM eligible
    WHERE n % greatest(total / ${size}::int, 1) = 0 AND n / greatest(total / ${size}::int, 1) < ${size}::int
    ORDER BY to_rank, rank`;
}

export function bandCoverage(language: string, toRanks: number[]) {
  return Prisma.sql`
    SELECT b.to_rank,
           (SELECT coalesce(sum(count), 0) FROM lemma_frequencies
             WHERE language = ${language} AND rank <= b.to_rank)::float8 AS covered,
           (SELECT coalesce(sum(count), 0) FROM lemma_frequencies
             WHERE language = ${language})::float8 AS total
    FROM unnest(${toRanks}::int[]) AS b(to_rank)
    ORDER BY b.to_rank`;
}
