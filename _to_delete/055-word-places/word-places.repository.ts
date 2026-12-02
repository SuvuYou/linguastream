import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import { lineHits, placeLines, type LineHitRow, type PlaceLineRow } from "./word-places.sql";

export interface PlacesWord {
  id: string;
  lemma: string;
  language: string;
  nativeLanguage: string;
}

export interface ConnectionRow {
  id: string;
  videoId: string | null;
  lineId: string | null;
  startMs: number;
  endMs: number;
  sentence: string;
  translation: string | null;
  meaning: unknown;
  line: { words: unknown } | null;
}

export interface PlaceVideoRow {
  id: string;
  youtubeVideoId: string;
  title: string;
  channelName: string | null;
  createdAt: Date;
}

export interface CachedPickRow {
  sentenceHash: string;
  entryWord: string;
  entryPos: string;
  senseIndex: number;
  gloss: string | null;
}

@Injectable()
export class WordPlacesRepository {
  async word(userId: string, wordId: string): Promise<PlacesWord | null> {
    const row = await db.vocabularyWord.findFirst({
      where: { id: wordId, userId, savedAt: { not: null } },
      select: { id: true, lemma: true, language: true, user: { select: { nativeLanguage: true } } },
    });
    return row && { id: row.id, lemma: row.lemma, language: row.language, nativeLanguage: row.user.nativeLanguage };
  }

  lineHits(userId: string, lemma: string): Promise<LineHitRow[]> {
    return db.$queryRaw<LineHitRow[]>(lineHits(userId, lemma));
  }

  connections(userId: string, wordId: string): Promise<ConnectionRow[]> {
    return db.connection.findMany({
      where: { wordId, word: { userId } },
      orderBy: [{ startMs: "asc" }, { id: "asc" }],
      select: {
        id: true,
        videoId: true,
        lineId: true,
        startMs: true,
        endMs: true,
        sentence: true,
        translation: true,
        meaning: true,
        line: { select: { words: true } },
      },
    });
  }

  videos(userId: string, ids: string[]): Promise<PlaceVideoRow[]> {
    return db.video.findMany({
      where: { userId, id: { in: ids } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, youtubeVideoId: true, title: true, channelName: true, createdAt: true },
    });
  }

  lines(userId: string, lineIds: string[], nativeLanguage: string): Promise<PlaceLineRow[]> {
    if (lineIds.length === 0) return Promise.resolve([]);
    return db.$queryRaw<PlaceLineRow[]>(placeLines(userId, lineIds, nativeLanguage));
  }

  cachedPicks(userId: string, language: string, lemma: string, hashes: string[]): Promise<CachedPickRow[]> {
    if (hashes.length === 0) return Promise.resolve([]);
    return db.sensePick.findMany({
      where: { userId, language, lemma, sentenceHash: { in: hashes } },
      select: { sentenceHash: true, entryWord: true, entryPos: true, senseIndex: true, gloss: true },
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
