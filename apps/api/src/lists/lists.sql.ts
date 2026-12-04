import { Prisma } from "@linguastream/db";

export const dueByList = (userId: string, now: Date) => Prisma.sql`
  SELECT dw.deck_id AS "listId", count(*)::int AS "due"
  FROM deck_words dw
  JOIN decks d ON d.id = dw.deck_id
  JOIN cards c ON c.word_id = dw.word_id
  WHERE d.user_id = ${userId}::uuid AND c.due <= ${now}
  GROUP BY dw.deck_id`;
