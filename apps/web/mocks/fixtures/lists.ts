import { LIST_MAX, type CreateList, type UpdateList, type WordList } from "@linguastream/contracts";
import { MOCK_NOTEBOOK_LISTS } from "./notebook";

const CREATED = "2026-11-20T10:00:00.000Z";

const SEEDS: [description: string | null, words: number, due: number][] = [
  ["Words from the Hamburg videos", 18, 6],
  ["Cooking and food", 31, 11],
  ["Separable and inseparable", 12, 0],
];

const seed = (): WordList[] =>
  MOCK_NOTEBOOK_LISTS.map((ref, k) => {
    const [description, words, due] = SEEDS[k]!;
    return { id: ref.id, name: ref.name, description, icon: ref.icon!, color: ref.color as WordList["color"], words, due, created_at: CREATED, card_layout: null };
  });

let lists = seed();
let next = 100;

export function resetMockLists() {
  lists = seed();
  next = 100;
}

export const mockLists = () => ({ lists: structuredClone(lists) });

export class MockListError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase("de") === b.trim().toLocaleLowerCase("de");

function checkName(name: string, except?: string) {
  if (lists.some((list) => list.id !== except && sameName(list.name, name)))
    throw new MockListError(409, "You already have a list with this name");
}

export function mockCreateList(input: CreateList): WordList {
  if (lists.length >= LIST_MAX) throw new MockListError(409, `You can have at most ${LIST_MAX} lists`);
  checkName(input.name);
  const list: WordList = {
    id: `0190f3c2-7d1a-7c00-8f00-${String(next++).padStart(12, "0")}`,
    name: input.name.trim(),
    description: input.description?.trim() || null,
    icon: input.icon ?? [...input.name.trim()][0]!.toLocaleUpperCase("de"),
    color: input.color,
    words: 0,
    due: 0,
    created_at: new Date().toISOString(),
    card_layout: null,
  };
  lists = [...lists, list];
  return list;
}

export function mockUpdateList(listId: string, change: UpdateList): WordList | undefined {
  const list = lists.find((l) => l.id === listId);
  if (!list) return undefined;
  if (change.name !== undefined) checkName(change.name, listId);
  const updated: WordList = {
    ...list,
    ...(change.name !== undefined && { name: change.name.trim() }),
    ...(change.description !== undefined && { description: change.description?.trim() || null }),
    ...(change.icon !== undefined && { icon: change.icon }),
    ...(change.color !== undefined && { color: change.color }),
    ...(change.card_layout !== undefined && { card_layout: change.card_layout }),
  };
  lists = lists.map((l) => (l.id === listId ? updated : l));
  return updated;
}

export function mockDeleteList(listId: string) {
  if (!lists.some((l) => l.id === listId)) return undefined;
  lists = lists.filter((l) => l.id !== listId);
  return { list_id: listId };
}
