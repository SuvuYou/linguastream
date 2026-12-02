# 034 – Tasks

- [x] 1. Migration `20261127210000_dictionary_forms_by_lemma` (index on `dictionary_forms(language, lemma)`); `DictionaryRepository.forms`; `WordLookup.forms`.
- [x] 2. `lib/watch/grammar.ts`: `describeMorph`, `genderName`, `flagName`, `groupForms`.
- [x] 3. `WordDetails` (sidebar view, Radix tabs); "Details" in `WordPopup`; `useWordPopup` keeps the view open across clicks and play.
- [x] 4. Mocks: forms and morphology for a few words.
- [x] 5. Tests; docs, D-115.
- [x] 6. On your machine: `pnpm db:migrate`, `pnpm lint && pnpm typecheck && pnpm test`, try Details on a verb and a noun.
