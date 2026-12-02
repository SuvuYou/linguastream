import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import { lemmaForms, lemmasOfForm, savedLemmas, searchLines, type LemmaFormRow, type SearchInput, type SearchRow } from "./search.sql";

@Injectable()
export class SearchRepository {
  async languages(userId: string): Promise<{ learningLanguage: string; nativeLanguage: string } | null> {
    return db.user.findUnique({ where: { id: userId }, select: { learningLanguage: true, nativeLanguage: true } });
  }

  lemmaForms(userId: string, lemmas: string[]): Promise<LemmaFormRow[]> {
    return db.$queryRaw<LemmaFormRow[]>(lemmaForms(userId, lemmas));
  }

  async lemmasOfForm(language: string, form: string): Promise<string[]> {
    const rows = await db.$queryRaw<{ lemma: string }[]>(lemmasOfForm(language, form));
    return rows.map((row) => row.lemma);
  }

  async savedLemmas(userId: string, lineIds: string[]): Promise<Map<string, Set<string>>> {
    const saved = new Map<string, Set<string>>();
    if (lineIds.length === 0) return saved;
    const rows = await db.$queryRaw<{ lineId: string; lemma: string }[]>(savedLemmas(userId, lineIds));
    for (const row of rows) saved.set(row.lineId, (saved.get(row.lineId) ?? new Set()).add(row.lemma));
    return saved;
  }

  search(input: SearchInput): Promise<SearchRow[]> {
    return db.$queryRaw<SearchRow[]>(searchLines(input));
  }
}
