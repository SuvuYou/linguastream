import { Injectable } from "@nestjs/common";
import {
  PLACES_MAX,
  type PersonalMeaning,
  type SavedWord,
  type SensePick,
  type SenseTranslation,
  type SetWordStatus,
  type WordStatus,
} from "@linguastream/contracts";
import { db } from "@linguastream/db";
import { PLACE_SELECT, personalOf, type PlaceRow } from "./places";

export interface WordRow {
  id: string;
  language: string;
  lemma: string;
  status: WordStatus;
  ownTranslation: string | null;
  senseTranslations: unknown;
  note: string | null;
  frontConnectionId: string | null;
  placesTotal: number;
  places: PlaceRow[];
}

export interface WordChanges {
  ownTranslation?: string | null;
  note?: string | null;
  senseTranslations?: SenseTranslation[];
  frontConnectionId?: string | null;
}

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

  async ownTranslations(userId: string, language: string, lemmas: string[]): Promise<Map<string, string>> {
    if (lemmas.length === 0) return new Map();
    const rows = await db.vocabularyWord.findMany({
      where: { userId, language, lemma: { in: lemmas }, ownTranslation: { not: null } },
      select: { lemma: true, ownTranslation: true },
    });
    return new Map(rows.map((r) => [r.lemma, r.ownTranslation!]));
  }

  async status(userId: string, language: string, lemma: string): Promise<WordStatus> {
    const row = await db.vocabularyWord.findUnique({
      where: { userId_language_lemma: { userId, language, lemma } },
      select: { status: true },
    });
    return row?.status ?? "unknown";
  }

  async setStatus(userId: string, { language, lemma, status }: SetWordStatus): Promise<void> {
    const now = new Date();
    await db.$transaction([
      db.vocabularyWord.upsert({
        where: { userId_language_lemma: { userId, language, lemma } },
        create: { userId, language, lemma, status, statusSource: "manual", addedAt: now },
        update: { status, statusSource: "manual" },
      }),
      db.vocabularyWord.updateMany({ where: { userId, language, lemma, addedAt: null }, data: { addedAt: now } }),
    ]);
  }

  async savedInfo(
    userId: string,
    language: string,
    lemma: string,
    lineId: string,
  ): Promise<{ connections: number; savedHere: boolean; personal: PersonalMeaning | null }> {
    const word = await db.vocabularyWord.findUnique({
      where: { userId_language_lemma: { userId, language, lemma } },
      select: {
        id: true,
        savedAt: true,
        ownTranslation: true,
        senseTranslations: true,
        note: true,
        _count: { select: { connections: true } },
      },
    });
    if (!word) return { connections: 0, savedHere: false, personal: null };
    const here = await db.connection.count({ where: { wordId: word.id, OR: [{ lineId }, { nextLineId: lineId }] } });
    return {
      connections: word._count.connections,
      savedHere: here > 0,
      personal: word.savedAt ? personalOf(word) : null,
    };
  }

  async word(userId: string, wordId: string): Promise<WordRow | null> {
    const row = await db.vocabularyWord.findFirst({
      where: { id: wordId, userId, addedAt: { not: null } },
      select: {
        id: true,
        language: true,
        lemma: true,
        status: true,
        ownTranslation: true,
        senseTranslations: true,
        note: true,
        card: { select: { frontConnectionId: true } },
        _count: { select: { connections: true } },
        connections: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PLACES_MAX, select: PLACE_SELECT },
      },
    });
    if (!row) return null;
    const { card, _count, connections, ...word } = row;
    return {
      ...word,
      frontConnectionId: card?.frontConnectionId ?? null,
      placesTotal: _count.connections,
      places: connections,
    };
  }

  async deleteWord(userId: string, wordId: string): Promise<{ language: string; lemma: string } | null> {
    return db.$transaction(async (tx) => {
      const word = await tx.vocabularyWord.findFirst({ where: { id: wordId, userId }, select: { language: true, lemma: true } });
      if (!word) return null;
      await tx.vocabularyWord.delete({ where: { id: wordId } });
      return word;
    });
  }

  async hasConnection(wordId: string, connectionId: string): Promise<boolean> {
    return (await db.connection.count({ where: { id: connectionId, wordId } })) > 0;
  }

  async update(wordId: string, { frontConnectionId, senseTranslations, ...fields }: WordChanges): Promise<void> {
    await db.$transaction(async (tx) => {
      const data = { ...fields, ...(senseTranslations ? { senseTranslations } : {}) };
      if (Object.keys(data).length > 0) await tx.vocabularyWord.update({ where: { id: wordId }, data });
      if (frontConnectionId !== undefined)
        await tx.card.upsert({
          where: { wordId },
          create: { wordId, frontConnectionId },
          update: { frontConnectionId },
        });
    });
  }

  async save(userId: string, input: SaveInput): Promise<SavedWord> {
    const { language, lemma, connection } = input;
    return db.$transaction(async (tx) => {
      const now = new Date();
      const found = await tx.vocabularyWord.upsert({
        where: { userId_language_lemma: { userId, language, lemma } },
        create: { userId, language, lemma, status: "learning", statusSource: "save", savedAt: now, addedAt: now },
        update: {},
        select: { id: true, status: true, savedAt: true, addedAt: true },
      });
      const promote = found.status === "unknown" || found.status === "ignored";
      const word = await tx.vocabularyWord.update({
        where: { id: found.id },
        data: {
          ...(promote ? { status: "learning" as const, statusSource: "save" as const } : {}),
          ...(found.savedAt ? {} : { savedAt: now }),
          ...(found.addedAt ? {} : { addedAt: now }),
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
    nextLineId?: string | null;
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
