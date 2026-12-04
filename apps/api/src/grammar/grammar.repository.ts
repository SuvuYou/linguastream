import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import type { GrammarGender } from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";
import type { NounInfo } from "./grammar";

const GENDERS: readonly string[] = ["m", "f", "n"];

@Injectable()
export class GrammarRepository {
  async line(userId: string, videoId: string, index: number): Promise<{ language: string; words: StoredWord[] } | null> {
    const track = await db.track.findFirst({
      where: { videoId, status: "ready", video: { userId } },
      orderBy: { createdAt: "desc" },
      select: { language: true, lines: { where: { index }, select: { words: true } } },
    });
    const line = track?.lines[0];
    if (!track || !line) return null;
    return { language: track.language, words: (line.words as unknown as StoredWord[] | null) ?? [] };
  }

  async nouns(language: string, lemmas: readonly string[]): Promise<Map<string, NounInfo>> {
    if (lemmas.length === 0) return new Map();
    const rows = await db.dictionaryEntry.findMany({
      where: { language, pos: "noun", word: { in: [...new Set(lemmas)] } },
      select: { word: true, gender: true },
      orderBy: { id: "asc" },
    });
    const genders = new Map<string, Set<string>>();
    for (const row of rows) {
      const set = genders.get(row.word) ?? new Set<string>();
      if (row.gender && GENDERS.includes(row.gender)) set.add(row.gender);
      genders.set(row.word, set);
    }
    return new Map(
      [...genders].map(([word, set]) => [word, { gender: set.size === 1 ? ([...set][0] as GrammarGender) : null }]),
    );
  }
}
