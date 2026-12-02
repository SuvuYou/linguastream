# 007 – Indexes proven with EXPLAIN ANALYZE
Status: done
Roadmap step: A2 (Trello Foundation card [7])

## Problem
The baseline (change 006) has only primary and unique keys. Postgres does not index foreign-key columns, and the card asks for indexes for subtitle lines by time window, due cards per user and lemma search, each backed by measurements.

## Method
`packages/db/perf/`: `seed.sql` generates about a year of heavy use on the friends instance in a separate `linguastream_perf` database (20 users, 1,000 videos, 800,000 lines with realistic per-word JSON, lemmas on a Zipf curve over 20,000 lemmas, 100,000 vocabulary rows, 40,000 cards, 200,000 review logs, 60,000 connections). `run.mjs` runs each query with `EXPLAIN (ANALYZE, BUFFERS)` (median of 5 after a warm-up; deletes rolled back) in three scenarios: no extra indexes; B, indexes on the current model; A, `user_id` copied onto `cards` and `lines`. Run: `pnpm --filter @linguastream/db perf -- --seed` (later runs without `--seed`).

## Results (Postgres 17.12, median ms; full plans in `results.md`)
| Query | No indexes | B | A |
|---|---:|---:|---:|
| 1. Lines of a track in a 2-minute window | 0.16 | 0.15 | 0.20 |
| 2. A user's due cards, 50 | 3.9 | 7.1 | 0.07 |
| 3. Lines with a common lemma (44 % of lines), first 50 | 0.08 | 0.12 | 4.1 |
| 3. Same, count | 21 | 29 | 19 |
| 3. Lines with a rare lemma, first 50 | 19 | 0.24 | 0.28 |
| 3. Same, count | 29 | 0.20 | 0.30 |
| 4. Delete a video | 3,449 | 6.1 | 10 |
| 4. Delete a word | 18 | 0.14 | 0.30 |
| 5. Notebook page, 25 | 2.8 | 0.03 | 0.07 |

## Findings
- **Foreign-key indexes matter most.** Deleting a video deletes ~800 lines; for each, the `connections.line_id` trigger scanned the whole `connections` table (`calls=800`, ~3.4 s). With the index: 6 ms.
- **The lemma GIN index** makes searches for rare words 100× faster. Common words are fast without it: the planner scans and stops after 50 matches, or counts by scanning.
- **The time window needs no index:** the unique key (track_id, index) narrows to one track's 800 lines.
- **Due cards** run the same plan in "none" and B (the 3.9 / 7.1 difference is timing noise): the user's words joined to a scan of all cards. Fine at 20 users; copying `user_id` onto `cards` (A) is the measured fix if the instance grows to hundreds.
- **Copying `user_id` (A)** wins only for due cards and loses on common-lemma pages and deletes, at the cost of a duplicated column on 800,000 lines. Not adopted.

## Indexes added (D-097)
`lines` GIN (lemmas); `connections` (word_id), (video_id), (line_id); `line_translations` (line_id); `deck_words` (word_id); `review_logs` (card_id); `vocabulary_words` (user_id, saved_at DESC).

Not added: the time window, `user_id` copies, `tracks (video_id)` (the unique key on tracks starts with video_id, as do those of `lines` and `track_translations`).

## Notes
- The notebook index was measured as partial (`WHERE saved_at IS NOT NULL`). Prisma's schema cannot express partial indexes, and a hand-written one would look like drift to `migrate dev`, so the migration has the full index. Nulls sort last, so the query reads the same first entries; the index is larger.
- Seeding through `pg` runs the file as one transaction, so `VACUUM ANALYZE` runs separately after it.
