export { db } from "./client.js";
export * from "@prisma/client";
export { caseOf, casePhrases, type AnalysedWord, type Case, type CasePhrase } from "./grammar/case-phrases.js";
export { buildPhraseIndex, matchPhrase, type PhraseEntry, type PhraseIndex, type PhraseLine, type PhraseMatch, type PhraseWord } from "./dictionary/phrases.js";
