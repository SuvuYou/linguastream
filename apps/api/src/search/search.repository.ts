import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import { lemmasOfForm, searchLines, type SearchInput, type SearchRow } from "./search.sql";

@Injectable()
export class SearchRepository {
  async learningLanguage(userId: string): Promise<string | null> {
    const user = await db.user.findUnique({ where: { id: userId }, select: { learningLanguage: true } });
    return user?.learningLanguage ?? null;
  }

  async lemmasOfForm(language: string, form: string): Promise<string[]> {
    const rows = await db.$queryRaw<{ lemma: string }[]>(lemmasOfForm(language, form));
    return rows.map((row) => row.lemma);
  }

  search(input: SearchInput): Promise<SearchRow[]> {
    return db.$queryRaw<SearchRow[]>(searchLines(input));
  }
}
