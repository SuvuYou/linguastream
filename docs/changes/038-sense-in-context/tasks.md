# 038 – Tasks

- [x] 1. Migration `20261201230000_sense_picks` (table + `sense_source` enum, cascade on user delete).
- [x] 2. Contracts: `SensePick`, `WordSense`, `getWordSenseRoute`, `SetWordSense`, `setWordSenseRoute`; `ReviewConnection.meaning`.
- [x] 3. API: `ai/prompts/sense.ts`, `WordAi.pickSense`, `SenseRepository`, `SenseService`, routes on `WordLookupController`; save stores the meaning; review returns it.
- [x] 4. Web: `useWordSense`, `useSetWordSense`, `lib/watch/sense.ts`; popup gloss "in this sentence"; details "In this sentence" / "This one"; review "In this clip"; mocks.
- [x] 5. Tests; docs, D-119 (answers Q-34).
- [x] 6. On your machine: `pnpm db:migrate`, `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`, then the checks in the spec.

## Notes
- Cost: one short call per first lookup of a multi-sense word in a sentence (~$0.00007), counted against the 200 AI calls per user per day.
- New table with user data: covered by the user cascade, so account deletion needs no extra step.
- Fix after the first test: Wiktionary has senses that only name a relation ("nominalization of gut", "superlative degree of gut"). A word whose only sense is such a relation ("Beste") now still gets a Gemini call, and the prompt says to prefer real meanings and never copy the relation text into the translation (`isRelationGloss` in `ai/prompts/sense.ts`).
- Second fix (D-120): the real cause was the lemma. spaCy gave "Beste" the lemma "Gute", so the lookup showed the "Gute" entry. The analyse step now prefers the written form when the dictionary has it as a noun (`preferWrittenNouns` in `processing/analyse/analyse.ts`, `DictionaryRepository.nounLemmas`, `dictionaryNounLexicon`). Videos analysed before this keep "Gute" until they are re-processed.
