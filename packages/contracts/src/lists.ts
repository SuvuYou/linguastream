import { z } from "zod";
import { CardLayout } from "./card-layout.js";
import { defineRoute } from "./route.js";

export const LIST_MAX = 50;
export const LIST_NAME_MAX = 60;
export const LIST_DESCRIPTION_MAX = 200;
export const LIST_COLOURS = ["#83BAE7", "#FFB4A3", "#9EE6B8", "#FFE08A", "#C4B5FD", "#F2B880"] as const;
export const LIST_SYMBOLS = ["★", "✈", "♥", "☕"] as const;

export const ListColour = z.enum(LIST_COLOURS);
export const ListIcon = z.union([z.enum(LIST_SYMBOLS), z.string().regex(/^[\p{L}\p{N}]$/u)]);

const ListName = z.string().trim().min(1).max(LIST_NAME_MAX);
const ListDescription = z.string().trim().max(LIST_DESCRIPTION_MAX);

export const WordList = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  icon: z.string(),
  color: ListColour,
  words: z.number().int().nonnegative(),
  due: z.number().int().nonnegative(),
  created_at: z.iso.datetime(),
  card_layout: CardLayout.nullable(),
});

export type WordList = z.infer<typeof WordList>;

export const WordLists = z.object({ lists: z.array(WordList) });

export type WordLists = z.infer<typeof WordLists>;

export const CreateList = z.object({
  name: ListName,
  description: ListDescription.optional(),
  icon: ListIcon.optional(),
  color: ListColour,
});

export type CreateList = z.infer<typeof CreateList>;

export const UpdateList = z
  .object({
    name: ListName.optional(),
    description: ListDescription.nullable().optional(),
    icon: ListIcon.optional(),
    color: ListColour.optional(),
    card_layout: CardLayout.nullable().optional(),
  })
  .refine((change) => Object.values(change).some((value) => value !== undefined), { message: "Change at least one field" });

export type UpdateList = z.infer<typeof UpdateList>;

const ListParams = z.object({ listId: z.uuid() });

export const listListsRoute = defineRoute({ method: "GET", path: "/api/lists", response: WordLists });

export const createListRoute = defineRoute({ method: "POST", path: "/api/lists", body: CreateList, response: WordList });

export const updateListRoute = defineRoute({
  method: "PATCH",
  path: "/api/lists/:listId",
  params: ListParams,
  body: UpdateList,
  response: WordList,
});

export const deleteListRoute = defineRoute({
  method: "DELETE",
  path: "/api/lists/:listId",
  params: ListParams,
  response: z.object({ list_id: z.uuid() }),
});
