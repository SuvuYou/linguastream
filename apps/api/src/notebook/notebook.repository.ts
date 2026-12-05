import { CONNECTION_LINES } from "../vocabulary/connection-words";
import { Injectable } from "@nestjs/common";
import { db } from "@linguastream/db";
import type { WordStatus } from "@linguastream/contracts";
import { notebookCounts, notebookPage, type NotebookFilters, type NotebookPageInput, type NotebookRow } from "./notebook.sql";

export interface NotebookWordRow {
  id: string;
  language: string;
  lemma: string;
  status: WordStatus;
  addedAt: Date | null;
  ownTranslation: string | null;
  _count: { connections: number };
  connections: {
    id: string;
    videoId: string | null;
    youtubeVideoId: string;
    videoTitle: string;
    startMs: number;
    sentence: string;
    line: { words: unknown } | null;
  }[];
  decks: { deck: { id: string; name: string; icon: string | null; color: string | null } }[];
}

export interface NotebookListRow {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  _count: { words: number };
}

@Injectable()
export class NotebookRepository {
  async languages(userId: string): Promise<{ learningLanguage: string; nativeLanguage: string } | null> {
    return db.user.findUnique({ where: { id: userId }, select: { learningLanguage: true, nativeLanguage: true } });
  }

  page(input: NotebookPageInput): Promise<NotebookRow[]> {
    return db.$queryRaw<NotebookRow[]>(notebookPage(input));
  }

  async counts(filters: NotebookFilters): Promise<Map<string, number>> {
    const rows = await db.$queryRaw<{ status: string; count: number }[]>(notebookCounts(filters));
    return new Map(rows.map((r) => [r.status, r.count]));
  }

  words(userId: string, ids: string[]): Promise<NotebookWordRow[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return db.vocabularyWord.findMany({
      where: { userId, id: { in: ids } },
      select: {
        id: true,
        language: true,
        lemma: true,
        status: true,
        addedAt: true,
        ownTranslation: true,
        _count: { select: { connections: true } },
        connections: {
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: 1,
          select: {
            id: true,
            videoId: true,
            youtubeVideoId: true,
            videoTitle: true,
            startMs: true,
            sentence: true,
            ...CONNECTION_LINES,
          },
        },
        decks: {
          orderBy: { deck: { name: "asc" } },
          select: { deck: { select: { id: true, name: true, icon: true, color: true } } },
        },
      },
    });
  }

  async vocabularyTotal(userId: string, language: string): Promise<number> {
    return db.vocabularyWord.count({ where: { userId, language, addedAt: { not: null } } });
  }

  video(userId: string, videoId: string) {
    return db.video.findFirst({
      where: { id: videoId, userId },
      select: { id: true, title: true, youtubeVideoId: true, channelName: true },
    });
  }

  lists(userId: string, language: string): Promise<NotebookListRow[]> {
    return db.deck.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        icon: true,
        color: true,
        _count: { select: { words: { where: { word: { addedAt: { not: null }, language } } } } },
      },
    });
  }
}
