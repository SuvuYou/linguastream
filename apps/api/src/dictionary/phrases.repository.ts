import { Injectable } from "@nestjs/common";
import { buildPhraseIndex, db, type PhraseIndex } from "@linguastream/db";

@Injectable()
export class PhrasesRepository {
  private readonly indexes = new Map<string, Promise<PhraseIndex>>();

  index(language: string): Promise<PhraseIndex> {
    let index = this.indexes.get(language);
    if (!index) {
      index = this.load(language);
      index.catch(() => this.indexes.delete(language));
      this.indexes.set(language, index);
    }
    return index;
  }

  private async load(language: string): Promise<PhraseIndex> {
    const rows = await db.$queryRaw<{ word: string; gloss: string | null }[]>`
      SELECT DISTINCT ON (word) word, senses->0->>'gloss' AS gloss
        FROM dictionary_entries
       WHERE language = ${language} AND pos = 'verb' AND position(' ' in word) > 0
       ORDER BY word, id`;
    return buildPhraseIndex(rows.map((row) => ({ text: row.word, gloss: row.gloss })));
  }
}
