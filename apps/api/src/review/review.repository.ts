import { Injectable } from "@nestjs/common";
import type { ReviewRating, WordStatus } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { PLACE_SELECT, type PlaceRow } from "../vocabulary/places";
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


export interface DueCard extends Schedule {
  id: string;
  word: {
    id: string;
    language: string;
    lemma: string;
    status: WordStatus;
    ownTranslation: string | null;
    senseTranslations: unknown;
    note: string | null;
    nativeLanguage: string;
    connectionCount: number;
    connections: PlaceRow[];
  };
  frontConnection: PlaceRow | null;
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
        frontConnection: { select: PLACE_SELECT },
        word: {
          select: {
            id: true,
            language: true,
            lemma: true,
            status: true,
            ownTranslation: true,
            senseTranslations: true,
            note: true,
            user: { select: { nativeLanguage: true } },
            _count: { select: { connections: true } },
            connections: { orderBy: { createdAt: "desc" }, take: CONNECTIONS_PER_CARD, select: PLACE_SELECT },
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
        senseTranslations: word.senseTranslations,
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

  async lastLog(userId: string, cardId: string): Promise<{ id: string; before: Schedule } | null> {
    const log = await db.reviewLog.findFirst({
      where: { cardId, card: { word: { userId } } },
      orderBy: [{ reviewedAt: "desc" }, { id: "desc" }],
      select: { id: true, stateBefore: true },
    });
    if (!log) return null;
    const before = log.stateBefore as unknown as Omit<Schedule, "due" | "lastReview"> & {
      due: string;
      lastReview: string | null;
    };
    return {
      id: log.id,
      before: {
        ...before,
        due: new Date(before.due),
        lastReview: before.lastReview ? new Date(before.lastReview) : null,
      },
    };
  }

  async undo(cardId: string, logId: string, before: Schedule): Promise<void> {
    await db.$transaction([
      db.card.update({ where: { id: cardId }, data: before }),
      db.reviewLog.delete({ where: { id: logId } }),
    ]);
  }
}
