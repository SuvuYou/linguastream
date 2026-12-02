import { z } from "zod";
import { defineRoute } from "./route.js";
import { WordStatus } from "./words.js";

export const SEARCH_QUERY_MAX = 100;
export const SEARCH_PAGE_SIZE = 20;

export const SearchScope = z.enum(["original", "translation", "both"]);

export type SearchScope = z.infer<typeof SearchScope>;

export const SearchMatch = z.enum(["word", "phrase", "words", "translation"]);

export type SearchMatch = z.infer<typeof SearchMatch>;

export const TextRange = z.object({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

export type TextRange = z.infer<typeof TextRange>;

export const SearchClipWord = z.object({
  i: z.number().int().nonnegative(),
  text: z.string(),
  lemma: z.string(),
  matched: z.boolean(),
  saved: z.boolean(),
});

export type SearchClipWord = z.infer<typeof SearchClipWord>;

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
  words: z.array(SearchClipWord),
  word_i: z.number().int().nonnegative().nullable(),
});

export type SearchClip = z.infer<typeof SearchClip>;

export const SEARCH_FORMS_MAX = 8;

export const SearchWord = z.object({
  lemma: z.string(),
  pos: z.string().nullable(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  status: WordStatus,
  forms: z.array(z.string()).max(SEARCH_FORMS_MAX),
});

export type SearchWord = z.infer<typeof SearchWord>;

export const SearchPage = z.object({
  query: z.string(),
  word: SearchWord.nullable(),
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
    exact: z.literal("1").optional(),
    in: SearchScope.default("original"),
  }),
  response: SearchPage,
});
