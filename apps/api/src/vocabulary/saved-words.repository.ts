import { CONNECTION_LINES } from "./connection-words";
import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";

export interface SavedConnectionRow {
  startMs: number;
  sentence: string;
  meaning: unknown;
  line: { words: unknown } | null;
  word: { id: string; lemma: string; ownTranslation: string | null };
}

@Injectable()
export class SavedWordsRepository {
  async ownsVideo(userId: string, videoId: string): Promise<boolean> {
    return (await db.video.count({ where: { id: videoId, userId } })) > 0;
  }

  connections(userId: string, videoId: string): Promise<SavedConnectionRow[]> {
    return db.connection.findMany({
      where: { videoId, word: { userId, addedAt: { not: null } } },
      orderBy: [{ startMs: "asc" }, { id: "asc" }],
      select: {
        startMs: true,
        sentence: true,
        meaning: true,
        ...CONNECTION_LINES,
        word: { select: { id: true, lemma: true, ownTranslation: true } },
      },
    });
  }
}
