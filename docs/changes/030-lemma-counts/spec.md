# 030 – Lemma counts per video
Status: done
Roadmap step: B2 (Trello Core card [11]; D-052, D-067; D-111)

## Problem
The last processing step (`index`) did nothing. `video_lemma_counts` (D-052) stayed empty, so coverage ("% words known") and a video's word list had no data.

## Goal
- **`index` step:** counts every occurrence of each lemma in the track's analysed words and replaces the video's rows in `video_lemma_counts` (delete + one `INSERT … FROM unnest`, in a transaction). Counted: words with a lemma and a part of speech, except punctuation, symbols, numbers, `X`/`SPACE`, proper nouns (`PROPN`, so names don't become "unknown words") and the particle of a separable verb ("fange … an" counts `anfangen` once). Log: number of lemmas and words, no text.
- **Backfill:** when the worker starts, it counts lemmas for ready videos that have no counts yet (the newest ready track per video), one by one, without AI calls; a failure is logged and skipped.
- The full-text index for phrase search waits for C2 (D-067), where its query is written and measured. Word search already has the GIN index on `lines.lemmas` (change 007).

## Out of scope
Coverage and word-list screens (need word statuses, B5), full-text search (C2).

## Acceptance criteria
- [x] Counting rules unit-tested; repository on Postgres (replace, empty, newest ready track per video without counts); step and backfill through the worker (Redis).
- [x] On your machine: the checks; restart the worker and see "Counted lemmas for N of N earlier video(s)"; `SELECT lemma, count FROM video_lemma_counts WHERE video_id = '…' ORDER BY count DESC LIMIT 20;`
