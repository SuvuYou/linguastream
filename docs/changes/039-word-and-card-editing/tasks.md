# 039 – Tasks

- [x] 1. Migration `20261202000000_word_editing`: `vocabulary_words.sense_translations` (JSONB, default `[]`), `cards.front_connection_id` (FK to connections, set null on delete).
- [x] 2. Contracts: `SenseRef`, `SenseTranslation`, `PersonalMeaning`, `WordLookup.personal`, `ReviewCard.word.sense_translations`; `vocabulary.ts` with `VocabularyWordDetail`, `getVocabularyWordRoute`, `UpdateVocabularyWord`, `updateVocabularyWordRoute`.
- [x] 3. API: `vocabulary/places.ts` (place mapping shared with review), `VocabularyRepository.word/hasConnection/update`, `savedInfo` returns `personal`, `VocabularyWordService`, GET/PATCH routes; review uses the pinned place.
- [x] 4. Web: `lib/vocabulary/personal.ts`, `hooks/useVocabulary.ts`, `components/features/vocabulary/` (`WordEditForm`, `SavedFrom`, `MarkedSentence`), review `CardEditor`, details pencil and Saved from, popup shows your translation; mocks (`vocabulary` group).
- [x] 5. Tests; docs, D-121.
- [x] 6. On your machine: `pnpm db:migrate`, `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`, then the checks in the spec.

## Notes
- No new table: account deletion already cascades through `vocabulary_words` and `cards`.
- Places in the edit form and Saved from are capped at the newest 50 (`PLACES_MAX`), with "and N more".
