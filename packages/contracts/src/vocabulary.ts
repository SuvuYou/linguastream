import { z } from "zod";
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
