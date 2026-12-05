import { Injectable } from "@nestjs/common";
import { db, Prisma } from "@linguastream/db";
import { dueByList } from "./lists.sql";

export interface ListRow {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  cardLayout: unknown;
  createdAt: Date;
  _count: { words: number };
}

export interface ListFields {
  name?: string;
  description?: string | null;
  icon?: string;
  color?: string;
  cardLayout?: Prisma.InputJsonValue | typeof Prisma.DbNull;
}

const SELECT = {
  id: true,
  name: true,
  description: true,
  icon: true,
  color: true,
  cardLayout: true,
  createdAt: true,
  _count: { select: { words: true } },
} as const;

@Injectable()
export class ListsRepository {
  list(userId: string): Promise<ListRow[]> {
    return db.deck.findMany({ where: { userId }, orderBy: [{ name: "asc" }, { id: "asc" }], select: SELECT });
  }

  async due(userId: string, now: Date): Promise<Map<string, number>> {
    const rows = await db.$queryRaw<{ listId: string; due: number }[]>(dueByList(userId, now));
    return new Map(rows.map((row) => [row.listId, row.due]));
  }

  find(userId: string, listId: string): Promise<ListRow | null> {
    return db.deck.findFirst({ where: { id: listId, userId }, select: SELECT });
  }

  count(userId: string): Promise<number> {
    return db.deck.count({ where: { userId } });
  }

  async nameTaken(userId: string, name: string, except?: string): Promise<boolean> {
    const found = await db.deck.count({
      where: { userId, name: { equals: name, mode: "insensitive" }, ...(except ? { id: { not: except } } : {}) },
    });
    return found > 0;
  }

  create(userId: string, fields: Required<Pick<ListFields, "name" | "icon" | "color">> & ListFields): Promise<ListRow> {
    return db.deck.create({ data: { userId, ...fields }, select: SELECT });
  }

  update(listId: string, fields: ListFields): Promise<ListRow> {
    return db.deck.update({ where: { id: listId }, data: fields, select: SELECT });
  }

  async delete(userId: string, listId: string): Promise<boolean> {
    return (await db.deck.deleteMany({ where: { id: listId, userId } })).count > 0;
  }
}
