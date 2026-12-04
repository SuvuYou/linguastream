import { z } from "zod";
import { defineRoute } from "./route.js";
import { AiWordEntry, DictionaryEntry, SenseTranslation, WordStatus } from "./words.js";

export const CardState = z.enum(["new", "learning", "review", "relearning"]);

export type CardState = z.infer<typeof CardState>;

export const ReviewRating = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);

export type ReviewRating = z.infer<typeof ReviewRating>;

export const ReviewConnection = z.object({
  id: z.uuid(),
  video_id: z.uuid().nullable(),
  youtube_video_id: z.string(),
  video_title: z.string(),
  start_ms: z.number().int().nonnegative(),
  end_ms: z.number().int().nonnegative(),
  sentence: z.string(),
  translation: z.string().nullable(),
  pos: z.string().nullable(),
  highlight: z.array(z.string()),
  meaning: z
    .object({ entry_word: z.string(), entry_pos: z.string(), sense_index: z.number().int().nonnegative() })
    .nullable(),
});

export type ReviewConnection = z.infer<typeof ReviewConnection>;

export const NextDue = z.object({
  again: z.iso.datetime(),
  hard: z.iso.datetime(),
  good: z.iso.datetime(),
  easy: z.iso.datetime(),
});

export type NextDue = z.infer<typeof NextDue>;

export const ReviewCard = z.object({
  card_id: z.uuid(),
  state: CardState,
  due: z.iso.datetime(),
  reps: z.number().int().nonnegative(),
  lapses: z.number().int().nonnegative(),
  word: z.object({
    id: z.uuid(),
    language: z.string(),
    lemma: z.string(),
    status: WordStatus,
    own_translation: z.string().nullable(),
    sense_translations: z.array(SenseTranslation),
    note: z.string().nullable(),
  }),
  native_language: z.string(),
  front: ReviewConnection.nullable(),
  connections: z.number().int().nonnegative(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  entries: z.array(DictionaryEntry),
  ai: AiWordEntry.nullable(),
  next: NextDue,
  known_hint: z.object({ streak: z.number().int().positive() }).nullable(),
});

export type ReviewCard = z.infer<typeof ReviewCard>;

export const REVIEW_BATCH = 20;

export const ReviewQueue = z.object({
  cards: z.array(ReviewCard),
  due_count: z.number().int().nonnegative(),
});

export type ReviewQueue = z.infer<typeof ReviewQueue>;

export const getReviewQueueRoute = defineRoute({
  method: "GET",
  path: "/api/review/queue",
  query: z.object({
    limit: z.coerce.number().int().min(1).max(50).default(REVIEW_BATCH),
    list: z.uuid().optional(),
  }),
  response: ReviewQueue,
});

export const UPCOMING_MAX_DAYS = 8;

export const ReviewUpcoming = z.object({ due_count: z.number().int().nonnegative() });

export type ReviewUpcoming = z.infer<typeof ReviewUpcoming>;

export const getReviewUpcomingRoute = defineRoute({
  method: "GET",
  path: "/api/review/upcoming",
  query: z.object({
    until: z.iso.datetime({ offset: true }),
    list: z.uuid().optional(),
  }),
  response: ReviewUpcoming,
});

export const ReviewGrade = z.object({
  rating: ReviewRating,
  duration_ms: z.number().int().nonnegative().max(3_600_000).optional(),
});

export type ReviewGrade = z.infer<typeof ReviewGrade>;

export const ReviewGraded = z.object({
  card_id: z.uuid(),
  state: CardState,
  due: z.iso.datetime(),
  scheduled_days: z.number().int().nonnegative(),
  due_count: z.number().int().nonnegative(),
});

export type ReviewGraded = z.infer<typeof ReviewGraded>;

export const gradeReviewRoute = defineRoute({
  method: "POST",
  path: "/api/review/cards/:cardId/grade",
  params: z.object({ cardId: z.uuid() }),
  body: ReviewGrade,
  response: ReviewGraded,
});

export const undoReviewRoute = defineRoute({
  method: "POST",
  path: "/api/review/cards/:cardId/undo",
  params: z.object({ cardId: z.uuid() }),
  response: ReviewGraded,
});

export const KnownHintSnoozed = z.object({
  known_hint_after: z.number().int().positive(),
});

export type KnownHintSnoozed = z.infer<typeof KnownHintSnoozed>;

export const snoozeKnownHintRoute = defineRoute({
  method: "POST",
  path: "/api/review/cards/:cardId/known-hint/snooze",
  params: z.object({ cardId: z.uuid() }),
  response: KnownHintSnoozed,
});
