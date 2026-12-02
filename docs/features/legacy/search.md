# Search (legacy)

What the code does today, verified against commit `5e043e7` (2026-11-14). Rows marked **Removed** were taken out in Foundation card [3] (2026-11-24). Fate: **Keep**, **Change**, **Disable** or **Remove**. Target: `features/target/search.md`.

| Feature | Fate | Notes |
|---|---|---|
| Phrase search overlay (Cmd/Ctrl+K) with clip player | Keep | UI stays; finds nothing until C2, because `/api/search` returns an empty page |
| Meilisearch (local) as the search backend, admin reindex | Removed | Replaced by Postgres lemma arrays and full-text search (D-067) in C2 |
| "Find other cases" from a card | Keep | |
