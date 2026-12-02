# 042 – Plan

## Approach
- Languages and placement live on `users`. Placement words are ordinary `vocabulary_words` rows with `status = known`, `status_source = placement`, so the word pack, popup and later coverage ([5]) read them with no change.
- Placing runs in one Prisma interactive transaction, no raw SQL for the writes:
  1. Read the lemmas up to the chosen rank: `lemma_frequencies` where `language` and `rank <= N` (at most 8 000 strings).
  2. `vocabularyWord.deleteMany` where `user_id`, `language`, `status_source = placement`, `saved_at IS NULL` and `lemma NOT IN` that list: lowering the level puts those words back to unknown.
  3. `vocabularyWord.createMany({ data, skipDuplicates: true })` with `status = known`, `status_source = placement`. Prisma makes the UUID v7 ids like everywhere else; `skipDuplicates` (`ON CONFLICT DO NOTHING`) is what leaves words set by hand, saved, ignored or `unknown` alone.
  4. Update `users.placement_rank`, `users.onboarded_at`.
- The bands and coverage queries are reads Prisma can't express (`width_bucket`, filtered sums), so they are raw SQL in `apps/api/src/placement/placement.sql.ts` (D-085).
- Bands are a constant in contracts (`PLACEMENT_BANDS = [100, 300, 600, 1000, 2000, 4000, 8000]`), so the screen and the API share the edges and `PUT` accepts only 0 or an edge.
- Coverage per band: `sum(count) FILTER (rank <= edge) / sum(count)` over `lemma_frequencies` for the language; one query, cached in memory per language (dictionary data, not user content).
- Samples: per band, 6 lemmas at evenly spaced ranks, taking the nearest lemma that has a `dictionary_entries` row whose `pos` is not `name`. One query with `width_bucket` over the band; cached per language with the coverage.
- `onboarded` in the API is `onboarded_at IS NOT NULL`; `PUT /api/placement` sets it. Saving languages alone does not, because card [2] saves languages in step 1 and placement in step 2.

## Schema changes
Migration `20261202020000_placement_and_languages`:
- `users.ui_language text NOT NULL DEFAULT 'en'`
- `users.placement_rank integer NULL`
- `users.onboarded_at timestamptz NULL` (existing users stay null: decision 3)

## API changes
- `GET /api/user` → `CurrentUser` gains `ui_language`, `placement_rank: number | null`, `onboarded: boolean`.
- `PATCH /api/user` body `UpdateUser`: strict, at least one of `learning_language` (`de`), `native_language` (`en` | `uk`), `ui_language` (`en`) → `CurrentUser`. Learning (`de`) can't equal native (`en`/`uk`), so no merge check until more languages arrive.
- `GET /api/placement` → `PlacementBands`: `{ language, current_rank: number | null, bands: [{ from_rank, to_rank, coverage, sample: string[] }] }`.
- `PUT /api/placement` body `SetPlacement`: `{ rank: 0 | 100 | 300 | 600 | 1000 | 2000 | 4000 | 8000 }` → `{ rank, known_from_placement }`. `@RateLimit(10)`.

## Files touched
- `packages/db/prisma/schema.prisma`, new migration.
- `packages/contracts/src/user.ts` (+ test), new `packages/contracts/src/placement.ts` (+ test), `index.ts`.
- `apps/api/src/users/` controller, repository, integration test.
- New `apps/api/src/placement/` module: controller, service, repository, `placement.sql.ts` (reads only), tests; registered in `app.module.ts`.
- `apps/web/mocks/fixtures/user.ts` and test helpers that build a `CurrentUser` (new fields), new mock group `placement` for card [2].
- Docs: `features/target/vocabulary.md`, `features/target/account.md`, `architecture-target/` data model, decisions, `open-questions.md` (Q-05 out), Essential queue.

## Risks and rollback
- **Lemma spelling:** placement compares `lemma_frequencies.word` with `vocabulary_words.lemma`, which comes from `vocabularyLemma()` (spaCy lemma, separable verbs joined). If the two spell a lemma differently (capitalisation, joined particles), that word stays unknown after placement. Check on the test video before closing: count video lemmas found in `lemma_frequencies`.
- **Size:** at most 8 000 rows per placement; measured in the acceptance criteria.
- Rollback: the migration only adds nullable or defaulted columns; placement rows can be removed with `DELETE … WHERE status_source = 'placement'`.

## Tests
- Contracts: valid and invalid bodies, band edges, strict objects.
- Repository on Postgres: raise, lower, same level, 0; rows with source `manual`, `save`, saved placement rows, `ignored` and `unknown` untouched; `onboarded_at` and `placement_rank` set.
- Bands repository on Postgres with a small seeded frequency table: samples skip names and lemmas without entries; coverage rises with the band.
- Routes: 401, 400 (bad rank, language outside v1, unknown field), 403 from another origin, 200 shapes parsed by the contracts.
