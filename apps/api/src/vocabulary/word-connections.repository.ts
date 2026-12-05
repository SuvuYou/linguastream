import { CONNECTION_LINES } from "./connection-words";
import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";

export interface ConnectionsWord {
  id: string;
  lemma: string;
}

export interface ConnectionRow {
  id: string;
  videoId: string | null;
  startMs: number;
  endMs: number;
  sentence: string;
  translation: string | null;
  meaning: unknown;
  line: { words: unknown } | null;
}

export interface ConnectionVideoRow {
  id: string;
  youtubeVideoId: string;
  title: string;
  channelName: string | null;
}

@Injectable()
export class WordConnectionsRepository {
  word(userId: string, wordId: string): Promise<ConnectionsWord | null> {
    return db.vocabularyWord.findFirst({
      where: { id: wordId, userId, addedAt: { not: null } },
      select: { id: true, lemma: true },
    });
  }

  connections(userId: string, wordId: string): Promise<ConnectionRow[]> {
    return db.connection.findMany({
      where: { wordId, word: { userId } },
      orderBy: [{ startMs: "asc" }, { id: "asc" }],
      select: {
        id: true,
        videoId: true,
        startMs: true,
        endMs: true,
        sentence: true,
        translation: true,
        meaning: true,
        ...CONNECTION_LINES,
      },
    });
  }

  videos(userId: string, ids: string[]): Promise<ConnectionVideoRow[]> {
    return db.video.findMany({
      where: { userId, id: { in: ids } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, youtubeVideoId: true, title: true, channelName: true },
    });
  }

  async deleteConnection(userId: string, wordId: string, connectionId: string): Promise<number | null> {
    return db.$transaction(async (tx) => {
      const word = await tx.vocabularyWord.findFirst({ where: { id: wordId, userId }, select: { id: true } });
      if (!word) return null;
      const { count } = await tx.connection.deleteMany({ where: { id: connectionId, wordId } });
      if (count === 0) return null;
      return tx.connection.count({ where: { wordId } });
    });
  }
}
