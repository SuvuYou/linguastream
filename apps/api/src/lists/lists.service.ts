import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  cardLayoutOf,
  LIST_COLOURS,
  LIST_MAX,
  ListColour,
  type ApiError,
  type CreateList,
  type UpdateList,
  type WordList,
} from "@linguastream/contracts";
import { Prisma } from "@linguastream/db";
import { CLOCK, type Clock } from "../usage/spend-limiter";
import { ListsRepository, type ListRow } from "./lists.repository";

const notFound = () => new NotFoundException({ error: "List not found" } satisfies ApiError);
const nameTaken = () => new ConflictException({ error: "You already have a list with this name" } satisfies ApiError);

const firstLetter = (name: string) => [...name.trim()][0]!.toLocaleUpperCase("de");

function toList(row: ListRow, due: number): WordList {
  const color = ListColour.safeParse(row.color);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    icon: row.icon || firstLetter(row.name),
    color: color.success ? color.data : LIST_COLOURS[0],
    words: row._count.words,
    due,
    created_at: row.createdAt.toISOString(),
    card_layout: cardLayoutOf(row.cardLayout),
  };
}

@Injectable()
export class ListsService {
  constructor(
    @Inject(ListsRepository) private readonly lists: ListsRepository,
    @Inject(CLOCK) private readonly now: Clock,
  ) {}

  async all(userId: string): Promise<WordList[]> {
    const [rows, due] = await Promise.all([this.lists.list(userId), this.lists.due(userId, this.now())]);
    return rows.map((row) => toList(row, due.get(row.id) ?? 0));
  }

  async create(userId: string, input: CreateList): Promise<WordList> {
    if ((await this.lists.count(userId)) >= LIST_MAX)
      throw new ConflictException({ error: `You can have at most ${LIST_MAX} lists` } satisfies ApiError);
    if (await this.lists.nameTaken(userId, input.name)) throw nameTaken();
    const row = await this.lists.create(userId, {
      name: input.name,
      description: input.description || null,
      icon: input.icon ?? firstLetter(input.name),
      color: input.color,
    });
    return toList(row, 0);
  }

  async update(userId: string, listId: string, change: UpdateList): Promise<WordList> {
    const current = await this.lists.find(userId, listId);
    if (!current) throw notFound();
    if (change.name !== undefined && (await this.lists.nameTaken(userId, change.name, listId))) throw nameTaken();
    const { card_layout, ...fields } = change;
    const row = await this.lists.update(listId, {
      ...fields,
      ...(change.description !== undefined && { description: change.description || null }),
      ...(card_layout !== undefined && { cardLayout: card_layout ?? Prisma.DbNull }),
    });
    const due = await this.lists.due(userId, this.now());
    return toList(row, due.get(listId) ?? 0);
  }

  async delete(userId: string, listId: string): Promise<{ list_id: string }> {
    if (!(await this.lists.delete(userId, listId))) throw notFound();
    return { list_id: listId };
  }
}
