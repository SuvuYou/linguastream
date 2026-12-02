import { z } from "zod";
import { ReviewConnection } from "./review.js";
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
