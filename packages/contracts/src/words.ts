import { z } from "zod";
import { defineRoute } from "./route.js";

export const WordStatus = z.enum(["unknown", "learning", "known", "ignored"]);

export type WordStatus = z.infer<typeof WordStatus>;

export const WordSource = z.enum(["dictionary", "ai"]);

export type WordSource = z.infer<typeof WordSource>;

export const PackWord = z.object({
  lemma: z.string(),
  count: z.number().int().positive(),
  pos: z.string().nullable(),
  gender: z.string().nullable(),
  plural: z.string().nullable(),
  flags: z.array(z.string()),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  source: WordSource.nullable(),
  rank: z.number().int().positive().nullable(),
  parts: z.array(z.string()),
  status: WordStatus,
  own_translation: z.string().nullable(),
});

export type PackWord = z.infer<typeof PackWord>;

export const WordPack = z.object({
  video_id: z.uuid(),
  language: z.string(),
  native_language: z.string(),
  words: z.array(PackWord),
});

export type WordPack = z.infer<typeof WordPack>;

export const getWordPackRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/words",
  params: z.object({ videoId: z.uuid() }),
  response: WordPack,
});

export const DictionarySense = z.object({
  gloss: z.string(),
  glosses: z.array(z.string()),
  tags: z.array(z.string()),
  example: z.string().nullable(),
  example_en: z.string().nullable(),
});

export type DictionarySense = z.infer<typeof DictionarySense>;

export const DictionaryEntry = z.object({
  word: z.string(),
  pos: z.string(),
  gender: z.string().nullable(),
  plural: z.string().nullable(),
  flags: z.array(z.string()),
  senses: z.array(DictionarySense),
  ipa: z.array(z.string()).default([]),
  syllables: z.array(z.string()).default([]),
});

export type DictionaryEntry = z.infer<typeof DictionaryEntry>;

export const RelatedTerm = z.object({
  word: z.string(),
  tags: z.array(z.string()),
  note: z.string().nullable(),
  gloss: z.string().nullable(),
  gloss_source: z.enum(["dictionary", "ai"]).nullable(),
  rank: z.number().int().positive().nullable(),
});

export type RelatedTerm = z.infer<typeof RelatedTerm>;

export const RELATION_GROUPS = {
  phrases: { max: 12, shown: 6 },
  synonyms: { max: 8, shown: 4 },
  antonyms: { max: 6, shown: 6 },
  related: { max: 20, shown: 10 },
} as const;

export type RelationGroup = keyof typeof RELATION_GROUPS;

export const EntryRelations = z.object({
  word: z.string(),
  pos: z.string(),
  phrases: z.array(RelatedTerm),
  related: z.array(RelatedTerm),
  synonyms: z.array(RelatedTerm),
  antonyms: z.array(RelatedTerm),
});

export type EntryRelations = z.infer<typeof EntryRelations>;

export const ConstructionPart = z.object({
  word: z.string(),
  kind: z.enum(["prefix", "suffix", "interfix", "word"]),
  pos: z.string().nullable(),
  gloss: z.string().nullable(),
});

export type ConstructionPart = z.infer<typeof ConstructionPart>;

export const EntryEtymology = z.object({
  word: z.string(),
  pos: z.string(),
  gloss: z.string().nullable(),
  source: z.enum(["wiktionary", "split"]),
  parts: z.array(ConstructionPart),
});

export type EntryEtymology = z.infer<typeof EntryEtymology>;

export const AiWordEntry = z.object({
  pos: z.string().nullable(),
  gender: z.string().nullable(),
  gloss: z.string().nullable(),
  parts: z.array(z.string()),
});

export type AiWordEntry = z.infer<typeof AiWordEntry>;

export const WordForm = z.object({
  form: z.string(),
  pos: z.string(),
  tags: z.array(z.string()),
});

export type WordForm = z.infer<typeof WordForm>;

export const WORD_TRANSLATION_MAX = 200;
export const WORD_NOTE_MAX = 2000;

export const SenseRef = z.object({
  entry_word: z.string().min(1).max(100),
  entry_pos: z.string().min(1).max(40),
  sense_index: z.number().int().nonnegative().max(500),
});

export type SenseRef = z.infer<typeof SenseRef>;

export const SenseTranslation = SenseRef.extend({
  gloss: z.string().max(500),
  text: z.string().min(1).max(WORD_TRANSLATION_MAX),
});

export type SenseTranslation = z.infer<typeof SenseTranslation>;

export const PersonalMeaning = z.object({
  word_id: z.uuid(),
  own_translation: z.string().nullable(),
  sense_translations: z.array(SenseTranslation),
  note: z.string().nullable(),
});

export type PersonalMeaning = z.infer<typeof PersonalMeaning>;

export const WordSplit = z.object({
  verb: z.string(),
  particle: z.string(),
  prefix: z.string(),
  base: z.string(),
});

export type WordSplit = z.infer<typeof WordSplit>;

export const WordPhrase = z.object({
  text: z.string(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  words: z
    .array(z.object({ line_index: z.number().int().nonnegative(), i: z.number().int().nonnegative(), text: z.string() }))
    .min(2),
});

export type WordPhrase = z.infer<typeof WordPhrase>;

export const WordLookup = z.object({
  video_id: z.uuid(),
  line_index: z.number().int().nonnegative(),
  line: z.object({ text: z.string(), translation: z.string().nullable() }),
  word: z.object({
    i: z.number().int().nonnegative(),
    text: z.string(),
    pos: z.string().nullable(),
    morph: z.string().nullable(),
  }),
  language: z.string(),
  native_language: z.string(),
  lemma: z.string().nullable(),
  status: WordStatus,
  rank: z.number().int().positive().nullable(),
  gloss: z.string().nullable(),
  gloss_language: z.string().nullable(),
  entries: z.array(DictionaryEntry),
  forms: z.array(WordForm),
  split: WordSplit.nullable(),
  phrase: WordPhrase.nullable().optional(),
  ai: AiWordEntry.nullable(),
  connections: z.number().int().nonnegative(),
  saved_here: z.boolean(),
  personal: PersonalMeaning.nullable(),
});

export type WordLookup = z.infer<typeof WordLookup>;

export const WORD_LEMMA_MAX = 100;

export const WordUse = z.object({
  line_index: z.number().int().nonnegative(),
  i: z.number().int().nonnegative(),
  start_ms: z.number().int().nonnegative(),
  text: z.string(),
  marks: z.array(z.string()),
});

export type WordUse = z.infer<typeof WordUse>;

export const WordUses = z.object({
  lemma: z.string(),
  uses: z.array(WordUse),
});

export type WordUses = z.infer<typeof WordUses>;

export const getWordUsesRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/words/:lemma/uses",
  params: z.object({
    videoId: z.uuid(),
    lemma: z.string().trim().min(1).max(WORD_LEMMA_MAX),
  }),
  response: WordUses,
});

export const lookupWordRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/lines/:index/words/:i",
  params: z.object({
    videoId: z.uuid(),
    index: z.coerce.number().int().nonnegative(),
    i: z.coerce.number().int().nonnegative(),
  }),
  response: WordLookup,
});


export const SetWordStatus = z.object({
  language: z.string().min(2).max(16),
  lemma: z.string().trim().min(1).max(WORD_LEMMA_MAX),
  status: WordStatus,
});

export type SetWordStatus = z.infer<typeof SetWordStatus>;

export const setWordStatusRoute = defineRoute({
  method: "PUT",
  path: "/api/vocabulary/status",
  body: SetWordStatus,
  response: SetWordStatus,
});

export const SavedWord = z.object({
  language: z.string(),
  lemma: z.string(),
  status: WordStatus,
  connections: z.number().int().positive(),
  already_saved: z.boolean(),
});

export type SavedWord = z.infer<typeof SavedWord>;

export const saveWordRoute = defineRoute({
  method: "POST",
  path: "/api/videos/:videoId/lines/:index/words/:i/save",
  params: lookupWordRoute.params,
  response: SavedWord,
});

export const SenseSource = z.enum(["ai", "user", "single"]);

export type SenseSource = z.infer<typeof SenseSource>;

export const SensePick = z.object({
  entry_word: z.string(),
  entry_pos: z.string(),
  sense_index: z.number().int().nonnegative(),
  gloss: z.string().nullable(),
  source: SenseSource,
});

export type SensePick = z.infer<typeof SensePick>;

export const WordSense = z.object({
  pick: SensePick.nullable(),
  reason: z.enum(["no_entry", "limit", "unavailable"]).nullable(),
});

export type WordSense = z.infer<typeof WordSense>;

export const getWordSenseRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/lines/:index/words/:i/sense",
  params: lookupWordRoute.params,
  response: WordSense,
});

export const SetWordSense = SenseRef;

export type SetWordSense = z.infer<typeof SetWordSense>;

export const setWordSenseRoute = defineRoute({
  method: "PUT",
  path: "/api/videos/:videoId/lines/:index/words/:i/sense",
  params: lookupWordRoute.params,
  body: SetWordSense,
  response: WordSense,
});

const dictionaryParams = z.object({
  language: z.string().min(2).max(16),
  lemma: z.string().trim().min(1).max(WORD_LEMMA_MAX),
});

export const WordRelations = z.object({ entries: z.array(EntryRelations) });

export type WordRelations = z.infer<typeof WordRelations>;

export const getWordRelationsRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/related",
  params: dictionaryParams,
  response: WordRelations,
});

export const WordEtymology = z.object({ entries: z.array(EntryEtymology) });

export type WordEtymology = z.infer<typeof WordEtymology>;

export const getWordEtymologyRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/etymology",
  params: dictionaryParams,
  response: WordEtymology,
});

export const UsageTip = z.object({
  labels: z.array(z.string()),
  note: z.string().nullable(),
  source: z.enum(["dictionary", "ai"]),
});

export type UsageTip = z.infer<typeof UsageTip>;

export const WordUsage = z.object({
  tip: UsageTip.nullable(),
  reason: z.enum(["limit", "unavailable"]).nullable(),
});

export type WordUsage = z.infer<typeof WordUsage>;

export const getWordUsageRoute = defineRoute({
  method: "GET",
  path: "/api/dictionary/:language/:lemma/usage",
  params: dictionaryParams,
  query: SenseRef.extend({ sense_index: z.coerce.number().int().nonnegative().max(500) }),
  response: WordUsage,
});

export const USAGE_TAG_LABELS: Readonly<Record<string, string>> = {
  formal: "formal",
  informal: "informal",
  colloquial: "colloquial",
  slang: "slang",
  vulgar: "vulgar",
  derogatory: "derogatory",
  pejorative: "derogatory",
  offensive: "offensive",
  humorous: "humorous",
  euphemistic: "euphemism",
  literary: "literary",
  poetic: "poetic",
  figuratively: "figurative",
  dated: "dated",
  archaic: "archaic",
  obsolete: "obsolete",
  rare: "rare",
  regional: "regional",
  dialectal: "dialect",
  Austria: "Austrian",
  Switzerland: "Swiss",
  "Southern-Germany": "Southern Germany",
  "Northern-Germany": "Northern Germany",
  Bavaria: "Bavarian",
  Berlin: "Berlin",
};

export function usageLabels(tags: readonly string[]): string[] {
  return [...new Set(tags.flatMap((tag) => (Object.hasOwn(USAGE_TAG_LABELS, tag) ? [USAGE_TAG_LABELS[tag]!] : [])))];
}
