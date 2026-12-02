# 043 – Tasks
- [x] 1. Dictionary lookups `headwords` / `lemmasByForm` + Postgres tests; `dictionaryLemmaLexicon`.
- [x] 2. `correctLemmas` + checked `joinParticles` in `analyse.ts`, unit tests.
- [x] 3. Migration `analysis_version`, `ANALYSIS_VERSION = 2`, analyse step stores it.
- [x] 4. Move planner (pure) + unit tests.
- [x] 5. Repository: per-user re-analysis transaction (words, lemmas, counts, version, moves) + Postgres tests.
- [x] 6. Worker start-up re-analysis + tests; word data refresh after.
- [x] 7. Dry-run script listing planned moves (local only).
- [x] 8. You: `pg_dump`, dry run, worker run, change-042 query.
- [x] 9. Docs, decision, queue, Trello; full checks.
