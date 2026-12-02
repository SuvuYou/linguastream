import { Injectable } from "@nestjs/common";
import { PLACEMENT_BANDS, PLACEMENT_SAMPLE_SIZE, type PlacementBand, type PreviewWord } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { bandCoverage, bandSamples } from "./placement.sql";
import { PREVIEW_SENTENCES } from "./preview";

const INSERT_BATCH = 1_000;

const FROM_RANKS = PLACEMENT_BANDS.map((_, i) => (i === 0 ? 1 : PLACEMENT_BANDS[i - 1]! + 1));
const TO_RANKS = [...PLACEMENT_BANDS];

@Injectable()
export class PlacementRepository {
  async bands(language: string): Promise<PlacementBand[]> {
    const [samples, coverage] = await Promise.all([
      db.$queryRaw<{ to_rank: number; word: string }[]>(
        bandSamples(language, FROM_RANKS, TO_RANKS, PLACEMENT_SAMPLE_SIZE),
      ),
      db.$queryRaw<{ to_rank: number; covered: number; total: number }[]>(bandCoverage(language, TO_RANKS)),
    ]);
    return TO_RANKS.map((toRank, i) => {
      const sums = coverage.find((row) => row.to_rank === toRank);
      return {
        from_rank: FROM_RANKS[i]!,
        to_rank: toRank,
        coverage: sums && sums.total > 0 ? sums.covered / sums.total : 0,
        sample: samples.filter((row) => row.to_rank === toRank).map((row) => row.word),
      };
    });
  }

  async preview(language: string): Promise<PreviewWord[]> {
    const tokens = PREVIEW_SENTENCES[language] ?? [];
    const lemmas = [...new Set(tokens.flatMap((t) => (t.lemma ? [t.lemma] : [])))];
    const rows =
      lemmas.length === 0
        ? []
        : await db.lemmaFrequency.findMany({ where: { language, word: { in: lemmas } }, select: { word: true, rank: true } });
    const ranks = new Map(rows.map((row) => [row.word, row.rank]));
    return tokens.map((t) => ({ text: t.text, rank: (t.lemma && ranks.get(t.lemma)) || null }));
  }

  /**
   * Marks every lemma up to `rank` known as placement and drops placement words above it,
   * leaving saved words and any word with a status of its own. Returns how many words
   * placement now marks. Never touches cards (D-041).
   */
  async save(userId: string, language: string, rank: number): Promise<number> {
    return db.$transaction(
      async (tx) => {
        const lemmas =
          rank === 0
            ? []
            : (
                await tx.lemmaFrequency.findMany({
                  where: { language, rank: { lte: rank } },
                  select: { word: true },
                })
              ).map((row) => row.word);

        await tx.vocabularyWord.deleteMany({
          where: { userId, language, statusSource: "placement", savedAt: null, lemma: { notIn: lemmas } },
        });
        for (let i = 0; i < lemmas.length; i += INSERT_BATCH) {
          await tx.vocabularyWord.createMany({
            data: lemmas.slice(i, i + INSERT_BATCH).map((lemma) => ({
              userId,
              language,
              lemma,
              status: "known" as const,
              statusSource: "placement" as const,
            })),
            skipDuplicates: true,
          });
        }
        await tx.user.update({ where: { id: userId }, data: { placementRank: rank } });
        await tx.user.updateMany({ where: { id: userId, onboardedAt: null }, data: { onboardedAt: new Date() } });

        return tx.vocabularyWord.count({ where: { userId, language, statusSource: "placement" } });
      },
      { timeout: 30_000 },
    );
  }
}
