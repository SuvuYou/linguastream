import { Injectable } from "@nestjs/common";
import type { SavedWord, SensePick, SetWordStatus, WordStatus } from "@linguastream/contracts";
import { db } from "@linguastream/db";

@Injectable()
export class VocabularyRepository {
  async statuses(userId: string, language: string, lemmas: string[]): Promise<Map<string, WordStatus>> {
    if (lemmas.length === 0) return new Map();
    const rows = await db.vocabularyWord.findMany({
      where: { userId, language, lemma: { in: lemmas } },
      select: { lemma: true, status: true },
    });
    return new Map(rows.map((r) => [r.lemma, r.status]));
  }

  async status(userId: string, language: string, lemma: string): Promise<WordStatus> {
    const row = await db.vocabularyWord.findUnique({
      where: { userId_language_lemma: { userId, language, lemma } },
      select: { status: true },
    });
    return row?.status ?? "unknown";
  }

  async setStatus(userId: string, { language, lemma, status }: SetWordStatus): Promise<void> {
    await db.vocabularyWord.upsert({
      where: { userId_language_lemma: { userId, language, lemma } },
      create: { userId, language, lemma, status, statusSource: "manual" },
      update: { status, statusSource: "manual" },
    });
  }

  async savedInfo(
    userId: string,
    language: string,
    lemma: string,
    lineId: string,
  ): Promise<{ connections: number; savedHere: boolean }> {
    const [connections, here] = await Promise.all([
      db.connection.count({ where: { word: { userId, language, lemma } } }),
      db.connection.count({ where: { lineId, word: { userId, language, lemma } } }),
    ]);
    return { connections, savedHere: here > 0 };
  }

  async save(userId: string, input: SaveInput): Promise<SavedWord> {
    const { language, lemma, connection } = input;
    return db.$transaction(async (tx) => {
      const now = new Date();
      const found = await tx.vocabularyWord.upsert({
        where: { userId_language_lemma: { userId, language, lemma } },
        create: { userId, language, lemma, status: "learning", statusSource: "save", savedAt: now },
        update: {},
        select: { id: true, status: true, savedAt: true },
      });
      const promote = found.status === "unknown" || found.status === "ignored";
      const word = await tx.vocabularyWord.update({
        where: { id: found.id },
        data: {
          ...(promote ? { status: "learning" as const, statusSource: "save" as const } : {}),
          ...(found.savedAt ? {} : { savedAt: now }),
        },
        select: { id: true, status: true },
      });
      await tx.card.upsert({ where: { wordId: word.id }, create: { wordId: word.id }, update: {} });
      const existing = await tx.connection.findFirst({
        where: { wordId: word.id, lineId: connection.lineId },
        select: { id: true },
      });
      if (!existing) {
        const { meaning, ...rest } = connection;
        await tx.connection.create({ data: { wordId: word.id, ...rest, ...(meaning ? { meaning } : {}) } });
      }
      const connections = await tx.connection.count({ where: { wordId: word.id } });
      return { language, lemma, status: word.status, connections, already_saved: existing !== null };
    });
  }
}

export interface SaveInput {
  language: string;
  lemma: string;
  connection: {
    videoId: string;
    lineId: string;
    youtubeVideoId: string;
    videoTitle: string;
    startMs: number;
    endMs: number;
    sentence: string;
    translation: string | null;
    pos: string | null;
    grammar: Record<string, string>;
    meaning?: SensePick | null;
  };
}
