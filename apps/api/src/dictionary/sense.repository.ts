import { Injectable } from "@nestjs/common";
import type { SensePick } from "@linguastream/contracts";
import { Prisma, db } from "@linguastream/db";

export interface SenseKey {
  userId: string;
  language: string;
  lemma: string;
  sentenceHash: string;
}

export type StoredPick = Omit<SensePick, "source"> & { source: "ai" | "user" };

@Injectable()
export class SenseRepository {
  async find({ userId, language, lemma, sentenceHash }: SenseKey): Promise<StoredPick | null> {
    const row = await db.sensePick.findUnique({
      where: { userId_language_lemma_sentenceHash: { userId, language, lemma, sentenceHash } },
      select: { entryWord: true, entryPos: true, senseIndex: true, gloss: true, source: true },
    });
    return row && toPick(row);
  }

  async save(key: SenseKey, pick: StoredPick): Promise<void> {
    const data = {
      entryWord: pick.entry_word,
      entryPos: pick.entry_pos,
      senseIndex: pick.sense_index,
      gloss: pick.gloss,
      source: pick.source,
    };
    await db.sensePick.upsert({
      where: {
        userId_language_lemma_sentenceHash: {
          userId: key.userId,
          language: key.language,
          lemma: key.lemma,
          sentenceHash: key.sentenceHash,
        },
      },
      create: { ...key, ...data },
      update: data,
    });
  }

  async markConnections(
    { userId, language, lemma }: Omit<SenseKey, "sentenceHash">,
    lineId: string,
    pick: SensePick,
    overwrite: boolean,
  ): Promise<void> {
    await db.connection.updateMany({
      where: {
        lineId,
        word: { userId, language, lemma },
        ...(overwrite ? {} : { meaning: { equals: Prisma.DbNull } }),
      },
      data: { meaning: pick },
    });
  }
}

function toPick(row: { entryWord: string; entryPos: string; senseIndex: number; gloss: string | null; source: "ai" | "user" }): StoredPick {
  return {
    entry_word: row.entryWord,
    entry_pos: row.entryPos,
    sense_index: row.senseIndex,
    gloss: row.gloss,
    source: row.source,
  };
}
