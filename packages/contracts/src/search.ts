import { z } from "zod";
import { defineRoute } from "./route.js";

export const SEARCH_QUERY_MAX = 100;
export const SEARCH_PAGE_SIZE = 20;

export const SearchMatch = z.enum(["word", "phrase", "words", "translation"]);

export type SearchMatch = z.infer<typeof SearchMatch>;

export const TextRange = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

export type TextRange = z.infer<typeof TextRange>;

export const SearchClip = z.object({
  video_id: z.uuid(),
  youtube_video_id: z.string(),
  video_title: z.string(),
  line_index: z.number().int().nonnegative(),
  start_ms: z.number().int().nonnegative(),
  end_ms: z.number().int().nonnegative(),
  text: z.string(),
  translation: z.string().nullable(),
  match: SearchMatch,
  marks: z.array(TextRange),
});

export type SearchClip = z.infer<typeof SearchClip>;

export const SearchPage = z.object({
  query: z.string(),
  items: z.array(SearchClip),
  page: z.number().int().nonnegative(),
  page_size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

export type SearchPage = z.infer<typeof SearchPage>;

export const searchLibraryRoute = defineRoute({
  method: "GET",
  path: "/api/library/search",
  query: z.object({
    q: z.string().trim().min(1).max(SEARCH_QUERY_MAX),
    page: z.coerce.number().int().nonnegative().default(0),
  }),
  response: SearchPage,
});
