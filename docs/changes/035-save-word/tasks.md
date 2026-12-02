# 035 – Tasks

- [x] 1. Contracts: `SavedWord`, `saveWordRoute`; `WordLookup.connections` / `saved_here`.
- [x] 2. `VocabularyRepository.save` (transaction) and `savedInfo`; `WordLookupRepository.line` returns the line ID, times, YouTube ID and title.
- [x] 3. `WordSaveService` + `POST …/save` on `WordLookupController`.
- [x] 4. Web: `useSaveWord`, `SaveWordButton` in the popup and details; mocks.
- [x] 5. Tests; docs, D-116.
- [x] 6. On your machine: `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`; save words on a real video and look at the three tables.

## Notes
- No schema change; account deletion already cascades to words, cards and connections.
- The legacy Decks/Study pages don't show these cards yet (B6 review cards [24]).
