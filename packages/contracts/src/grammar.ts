import { z } from "zod";
import { defineRoute } from "./route.js";

export const GrammarCase = z.enum(["Nom", "Acc", "Dat", "Gen"]);

export type GrammarCase = z.infer<typeof GrammarCase>;

export const GrammarGender = z.enum(["m", "f", "n"]);

export type GrammarGender = z.infer<typeof GrammarGender>;

export const GrammarWord = z.object({
  i: z.number().int().nonnegative(),
  text: z.string(),
  gender: GrammarGender.nullable(),
});

export const CasePhrase = z.object({
  words: z.array(z.number().int().nonnegative()).min(1),
  case: GrammarCase,
  solid: z.boolean(),
  reason: z.enum(["preposition", "form", "parser"]),
  cue: z.string().nullable(),
  gender: GrammarGender.nullable(),
  plural: z.boolean(),
});

export type CasePhrase = z.infer<typeof CasePhrase>;

export const FiniteVerb = z.object({
  i: z.number().int().nonnegative(),
  person: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable(),
  number: z.enum(["sing", "plur"]).nullable(),
  stem: z.string().nullable(),
  ending: z.string().nullable(),
  position: z.enum(["first", "second", "end"]).nullable(),
  particle: z.number().int().nonnegative().nullable(),
});

export type FiniteVerb = z.infer<typeof FiniteVerb>;

export const LineGrammar = z.object({
  line_index: z.number().int().nonnegative(),
  words: z.array(GrammarWord),
  phrases: z.array(CasePhrase),
  verbs: z.array(FiniteVerb),
});

export type LineGrammar = z.infer<typeof LineGrammar>;

export const getLineGrammarRoute = defineRoute({
  method: "GET",
  path: "/api/videos/:videoId/lines/:index/grammar",
  params: z.object({ videoId: z.uuid(), index: z.coerce.number().int().nonnegative() }),
  response: LineGrammar,
});
