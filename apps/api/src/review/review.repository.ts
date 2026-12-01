import { Injectable } from "@nestjs/common";
import type { ReviewRating, WordStatus } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import type { Schedule } from "./scheduler";

export const CONNECTIONS_PER_CARD = 50;

const SCHEDULE = {
  due: true,
  stability: true,
  difficulty: true,
  scheduledDays: true,
  learningSteps: true,
  reps: true,
  lapses: true,
  state: true,
  lastReview: true,
} as const;

export interface DueConnection {
  id: string;
  videoId: string | null;
  youtubeVideoId: string;
  videoTitle: string;
  startMs: number;
  endMs: number;
  sentence: string;
  translation: string | null;
  pos: string | null;
}

export interface DueCard extends Schedule {
  id: string;
  word: {
    id: string;
    language: string;
    lemma: string;
    status: WordStatus;
    ownTranslation: string | null;
    note: string | null;
    nativeLanguage: string;
    connectionCount: number;
    connections: DueConnection[];
  };
}

export interface GradeRecord {
  cardId: string;
  before: Schedule;
  after: Schedule;
  rating: ReviewRating;
  durationMs: number | null;
  reviewedAt: Date;
}

@Injectable()
export class ReviewRepository {
  async dueCards(userId: string, now: Date, limit: number): Promise<DueCard[]> {
    const rows = await db.card.findMany({
      where: { due: { lte: now }, word: { userId } },
      orderBy: [{ due: "asc" }, { id: "asc" }],
      take: limit,
      select: {
        id: true,
        ...SCHEDULE,
        word: {
          select: {
            id: true,
            language: true,
            lemma: true,
            status: true,
            ownTranslation: true,
            note: true,
            user: { select: { nativeLanguage: true } },
            _count: { select: { connections: true } },
            connections: {
              orderBy: { createdAt: "desc" },
              take: CONNECTIONS_PER_CARD,
              select: {
                id: true,
                videoId: true,
                youtubeVideoId: true,
                videoTitle: true,
                startMs: true,
                endMs: true,
                sentence: true,
                translation: true,
                pos: true,
              },
            },
          },
        },
      },
    });
    return rows.map(({ word, ...card }) => ({
      ...card,
      word: {
        id: word.id,
        language: word.language,
        lemma: word.lemma,
        status: word.status,
        ownTranslation: word.ownTranslation,
        note: word.note,
        nativeLanguage: word.user.nativeLanguage,
        connectionCount: word._count.connections,
        connections: word.connections,
      },
    }));
  }

  dueCount(userId: string, now: Date): Promise<number> {
    return db.card.count({ where: { due: { lte: now }, word: { userId } } });
  }

  cardForUser(userId: string, cardId: string): Promise<Schedule | null> {
    return db.card.findFirst({ where: { id: cardId, word: { userId } }, select: SCHEDULE });
  }

  async grade({ cardId, before, after, rating, durationMs, reviewedAt }: GradeRecord): Promise<void> {
    await db.$transaction([
      db.card.update({ where: { id: cardId }, data: after }),
      db.reviewLog.create({
        data: {
          cardId,
          rating,
          durationMs,
          reviewedAt,
          stateBefore: {
            ...before,
            due: before.due.toISOString(),
            lastReview: before.lastReview?.toISOString() ?? null,
          },
        },
      }),
    ]);
  }
}
