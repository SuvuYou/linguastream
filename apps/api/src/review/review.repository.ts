import { Injectable } from "@nestjs/common";
import type { ReviewRating, WordStatus } from "@linguastream/contracts";
import { db, Prisma } from "@linguastream/db";
import type { KnownHintState } from "./known-hint";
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
  knownHintAfter: number | null;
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

const dueWhere = (userId: string, now: Date, listId?: string) => ({
  due: { lte: now },
  word: { userId, ...(listId ? { decks: { some: { deckId: listId } } } : {}) },
});

@Injectable()
export class ReviewRepository {
  async dueCards(userId: string, now: Date, limit: number, listId?: string): Promise<DueCard[]> {
    const rows = await db.card.findMany({
      where: dueWhere(userId, now, listId),
      orderBy: [{ due: "asc" }, { id: "asc" }],
      take: limit,
      select: {
        id: true,
        ...SCHEDULE,
        knownHintAfter: true,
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

  dueCount(userId: string, now: Date, listId?: string): Promise<number> {
    return db.card.count({ where: dueWhere(userId, now, listId) });
  }

  async ownsList(userId: string, listId: string): Promise<boolean> {
    return (await db.deck.count({ where: { id: listId, userId } })) > 0;
  }

  cardForUser(userId: string, cardId: string): Promise<Schedule | null> {
    return db.card.findFirst({ where: { id: cardId, word: { userId } }, select: SCHEDULE });
  }

  async grade({ cardId, before, after, rating, durationMs, reviewedAt }: GradeRecord): Promise<void> {
    await db.$transaction([
      db.card.update({ where: { id: cardId }, data: rating === 1 ? { ...after, knownHintAfter: null } : after }),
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

  /** Right answers (Hard, Good, Easy) in a row since the newest Again, per card. */
  async streaks(userId: string, cardIds: readonly string[]): Promise<Map<string, number>> {
    if (cardIds.length === 0) return new Map();
    const rows = await db.$queryRaw<{ card_id: string; streak: number }[]>(Prisma.sql`
      SELECT l.card_id, count(*)::int AS streak
      FROM review_logs l
      JOIN cards c ON c.id = l.card_id
      JOIN vocabulary_words w ON w.id = c.word_id
      WHERE w.user_id = ${userId}::uuid
        AND l.card_id = ANY(${cardIds}::uuid[])
        AND l.rating > 1
        AND l.reviewed_at > COALESCE(
          (SELECT max(a.reviewed_at) FROM review_logs a WHERE a.card_id = l.card_id AND a.rating = 1),
          '-infinity'
        )
      GROUP BY l.card_id`);
    return new Map(rows.map((row) => [row.card_id, row.streak]));
  }

  async hintState(userId: string, cardId: string): Promise<KnownHintState | null> {
    const card = await db.card.findFirst({
      where: { id: cardId, word: { userId } },
      select: { scheduledDays: true, knownHintAfter: true, word: { select: { status: true } } },
    });
    return card && { status: card.word.status, scheduledDays: card.scheduledDays, knownHintAfter: card.knownHintAfter };
  }

  async snoozeKnownHint(userId: string, cardId: string, after: number): Promise<void> {
    await db.card.updateMany({ where: { id: cardId, word: { userId } }, data: { knownHintAfter: after } });
  }
}
