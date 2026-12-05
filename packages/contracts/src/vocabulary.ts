import { z } from "zod";
import { GrammarGender } from "./grammar.js";
import { ReviewConnection } from "./review.js";
import { TextRange } from "./search.js";
import { defineRoute } from "./route.js";
import { PersonalMeaning, SenseRef, WORD_NOTE_MAX, WORD_TRANSLATION_MAX, WordStatus } from "./words.js";

export const PLACES_MAX = 50;

export const VocabularyWordDetail = PersonalMeaning.extend({
  language: z.string(),
  lemma: z.string(),
  status: WordStatus,
  front_connection_id: z.uuid().nullable(),
  places: z.array(ReviewConnection),
  places_total: z.number().int().nonnegative(),
});

export type VocabularyWordDetail = z.infer<typeof VocabularyWordDetail>;

const wordParams = z.object({ wordId: z.uuid() });

export const getVocabularyWordRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  response: VocabularyWordDetail,
});

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();

export const UpdateVocabularyWord = z
  .object({
    own_translation: optionalText(WORD_TRANSLATION_MAX),
    note: optionalText(WORD_NOTE_MAX),
    sense_translation: SenseRef.extend({
      gloss: z.string().max(500),
      text: z.string().trim().max(WORD_TRANSLATION_MAX).nullable(),
    }).optional(),
    front_connection_id: z.uuid().nullable().optional(),
  })
  .refine((body) => Object.values(body).some((value) => value !== undefined), { message: "Nothing to update" });

export type UpdateVocabularyWord = z.infer<typeof UpdateVocabularyWord>;

export const updateVocabularyWordRoute = defineRoute({
  method: "PATCH",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  body: UpdateVocabularyWord,
  response: VocabularyWordDetail,
});

export const WORD_CONNECTIONS_PAGE_SIZE = 20;

export const WordConnection = z.object({
  id: z.uuid(),
  start_ms: z.number().int().nonnegative(),
  end_ms: z.number().int().nonnegative(),
  sentence: z.string(),
  translation: z.string().nullable(),
  marks: z.array(TextRange),
  meaning: SenseRef.extend({ gloss: z.string().nullable() }).nullable(),
});

export type WordConnection = z.infer<typeof WordConnection>;

export const WordConnectionVideo = z.object({
  video_id: z.uuid().nullable(),
  youtube_video_id: z.string().nullable(),
  title: z.string(),
  channel_name: z.string().nullable(),
  removed: z.boolean(),
  connections: z.array(WordConnection),
});

export type WordConnectionVideo = z.infer<typeof WordConnectionVideo>;

export const WordConnections = z.object({
  word_id: z.uuid(),
  lemma: z.string(),
  total: z.number().int().nonnegative(),
  page: z.number().int().nonnegative(),
  page_size: z.number().int().positive(),
  video_total: z.number().int().nonnegative(),
  videos: z.array(WordConnectionVideo),
});

export type WordConnections = z.infer<typeof WordConnections>;

export const getWordConnectionsRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words/:wordId/connections",
  params: wordParams,
  query: z.object({ page: z.coerce.number().int().nonnegative().default(0) }),
  response: WordConnections,
});

export const ConnectionDeleted = z.object({
  word_id: z.uuid(),
  connections: z.number().int().nonnegative(),
});

export type ConnectionDeleted = z.infer<typeof ConnectionDeleted>;

export const deleteConnectionRoute = defineRoute({
  method: "DELETE",
  path: "/api/vocabulary/words/:wordId/connections/:connectionId",
  params: z.object({ wordId: z.uuid(), connectionId: z.uuid() }),
  response: ConnectionDeleted,
});

export const NOTEBOOK_PAGE_SIZE = 25;
export const NOTEBOOK_QUERY_MAX = 100;

export const WordDeleted = z.object({ word_id: z.uuid(), language: z.string(), lemma: z.string() });

export type WordDeleted = z.infer<typeof WordDeleted>;

export const deleteVocabularyWordRoute = defineRoute({
  method: "DELETE",
  path: "/api/vocabulary/words/:wordId",
  params: wordParams,
  response: WordDeleted,
});

export const NotebookSort = z.enum(["newest", "frequent", "az"]);

export const GrammarPos = z.enum(["noun", "verb", "adj", "adv", "other"]);

export type GrammarPos = z.infer<typeof GrammarPos>;

export const VerbFeature = z.enum(["separable", "reflexive", "sein"]);

export type VerbFeature = z.infer<typeof VerbFeature>;

export type NotebookSort = z.infer<typeof NotebookSort>;

export const NotebookListRef = z.object({
  id: z.uuid(),
  name: z.string(),
  icon: z.string().nullable(),
  color: z.string().nullable(),
});

export type NotebookListRef = z.infer<typeof NotebookListRef>;

export const NotebookWord = z.object({
  word_id: z.uuid(),
  lemma: z.string(),
  status: WordStatus,
  pos: z.string().nullable(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  gloss_own: z.boolean(),
  rank: z.number().int().positive().nullable(),
  added_at: z.iso.datetime(),
  connections: z.number().int().nonnegative(),
  latest: z
    .object({
      id: z.uuid(),
      video_id: z.uuid().nullable(),
      youtube_video_id: z.string(),
      video_title: z.string(),
      start_ms: z.number().int().nonnegative(),
      sentence: z.string(),
      marks: z.array(TextRange),
    })
    .nullable(),
  lists: z.array(NotebookListRef),
});

export type NotebookWord = z.infer<typeof NotebookWord>;

export const NotebookCounts = z.object({
  all: z.number().int().nonnegative(),
  unknown: z.number().int().nonnegative(),
  learning: z.number().int().nonnegative(),
  known: z.number().int().nonnegative(),
  ignored: z.number().int().nonnegative(),
});

export type NotebookCounts = z.infer<typeof NotebookCounts>;

export const NotebookPage = z.object({
  items: z.array(NotebookWord),
  page: z.number().int().nonnegative(),
  page_size: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  counts: NotebookCounts,
  vocabulary_total: z.number().int().nonnegative(),
  video: z
    .object({
      id: z.uuid(),
      title: z.string(),
      youtube_video_id: z.string(),
      channel_name: z.string().nullable(),
    })
    .nullable(),
  lists: z.array(NotebookListRef.extend({ count: z.number().int().nonnegative() })),
});

export type NotebookPage = z.infer<typeof NotebookPage>;

export const listVocabularyRoute = defineRoute({
  method: "GET",
  path: "/api/vocabulary/words",
  query: z
    .object({
      status: WordStatus.optional(),
      video: z.uuid().optional(),
      list: z.uuid().optional(),
      saved: z.enum(["yes", "no"]).optional(),
      q: z.string().trim().max(NOTEBOOK_QUERY_MAX).optional(),
      from: z.iso.date().optional(),
      to: z.iso.date().optional(),
      pos: GrammarPos.optional(),
      gender: GrammarGender.optional(),
      verb: VerbFeature.optional(),
      sort: NotebookSort.default("newest"),
      page: z.coerce.number().int().nonnegative().default(0),
    })
    .refine((query) => !query.from || !query.to || query.from <= query.to, { message: "from is after to" }),
  response: NotebookPage,
});

export const SavedVideoWord = z.object({
  word_id: z.uuid(),
  lemma: z.string(),
  own_translation: z.string().nullable(),
  meaning_gloss: z.string().nullable(),
  start_ms: z.number().int().nonnegative(),
  sentence: z.string(),
  marks: z.array(TextRange),
});

export type SavedVideoWord = z.infer<typeof SavedVideoWord>;

export const SavedVideoWords = z.object({ words: z.array(SavedVideoWord) });

export type SavedVideoWords = z.infer<typeof SavedVideoWords>;

export const getSavedWordsRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/saved-words",
  params: z.object({ videoId: z.uuid() }),
  response: SavedVideoWords,
});

export const BULK_WORDS_MAX = 500;
export const ANKI_EXPORT_FILENAME = "linguastream-anki.txt";

const WordIds = z
  .array(z.uuid())
  .min(1)
  .max(BULK_WORDS_MAX)
  .refine((ids) => new Set(ids).size === ids.length, { message: "Word ids repeat" });

export const BulkWordAction = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_status"), status: WordStatus }),
  z.object({ type: z.literal("add_to_list"), list_id: z.uuid() }),
  z.object({ type: z.literal("remove_from_list"), list_id: z.uuid() }),
  z.object({ type: z.literal("delete") }),
]);

export type BulkWordAction = z.infer<typeof BulkWordAction>;

export const BulkWordsResult = z.object({
  action: z.enum(["set_status", "add_to_list", "remove_from_list", "delete"]),
  affected: z.number().int().nonnegative(),
});

export type BulkWordsResult = z.infer<typeof BulkWordsResult>;

export const bulkWordsRoute = defineRoute({
  method: "POST",
  path: "/api/vocabulary/words/bulk",
  body: z.object({ word_ids: WordIds, action: BulkWordAction }),
  response: BulkWordsResult,
});

export const exportWordsRoute = defineRoute({
  method: "POST",
  path: "/api/vocabulary/words/export",
  body: z.object({ word_ids: WordIds }),
  response: z.string(),
});
