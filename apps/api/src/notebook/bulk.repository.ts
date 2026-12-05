import { CONNECTION_LINES } from "../vocabulary/connection-words";
import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import type { WordStatus } from "@linguastream/contracts";

export interface ExportConnection {
  id: string;
  youtubeVideoId: string;
  videoTitle: string;
  startMs: number;
  sentence: string;
  translation: string | null;
  line: { words: unknown } | null;
}

export interface ExportWordRow {
  id: string;
  language: string;
  lemma: string;
  ownTranslation: string | null;
  card: { frontConnection: ExportConnection | null } | null;
  connections: ExportConnection[];
}

const CONNECTION = {
  id: true,
  youtubeVideoId: true,
  videoTitle: true,
  startMs: true,
  sentence: true,
  translation: true,
  ...CONNECTION_LINES,
} as const;

@Injectable()
export class BulkRepository {
  async setStatus(userId: string, ids: string[], status: WordStatus): Promise<number> {
    const now = new Date();
    const [changed] = await db.$transaction([
      db.vocabularyWord.updateMany({ where: { userId, id: { in: ids } }, data: { status, statusSource: "manual" } }),
      db.vocabularyWord.updateMany({ where: { userId, id: { in: ids }, addedAt: null }, data: { addedAt: now } }),
    ]);
    return changed.count;
  }

  async ownsList(userId: string, listId: string): Promise<boolean> {
    return (await db.deck.count({ where: { id: listId, userId } })) > 0;
  }

  async addToList(userId: string, ids: string[], listId: string): Promise<number> {
    const own = await db.vocabularyWord.findMany({ where: { userId, id: { in: ids } }, select: { id: true } });
    const added = await db.deckWord.createMany({
      data: own.map((word) => ({ deckId: listId, wordId: word.id })),
      skipDuplicates: true,
    });
    return added.count;
  }

  async removeFromList(userId: string, ids: string[], listId: string): Promise<number> {
    const removed = await db.deckWord.deleteMany({ where: { deckId: listId, wordId: { in: ids }, word: { userId } } });
    return removed.count;
  }

  async delete(userId: string, ids: string[]): Promise<number> {
    return (await db.vocabularyWord.deleteMany({ where: { userId, id: { in: ids } } })).count;
  }

  async nativeLanguage(userId: string): Promise<string> {
    return (await db.user.findUnique({ where: { id: userId }, select: { nativeLanguage: true } }))?.nativeLanguage ?? "en";
  }

  exportWords(userId: string, ids: string[]): Promise<ExportWordRow[]> {
    return db.vocabularyWord.findMany({
      where: { userId, id: { in: ids } },
      select: {
        id: true,
        language: true,
        lemma: true,
        ownTranslation: true,
        card: { select: { frontConnection: { select: CONNECTION } } },
        connections: { orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 1, select: CONNECTION },
      },
    });
  }
}
