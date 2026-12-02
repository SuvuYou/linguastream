# 030 – Tasks

- [x] 1. `processing/index/lemma-counts.ts` (`countLemmas`, `isCountedWord`); `NO_LEMMA_POS` and `HAS_LETTER` exported from `analyse.ts`.
- [x] 2. Repository: `replaceLemmaCounts`, `readyTracksWithoutLemmaCounts`; `insertLemmaCounts` in `processing.sql.ts`.
- [x] 3. `index` step handler; `TrackProcessor.indexTrack`; worker start-up backfill.
- [x] 4. Tests; docs, D-111.
- [x] 5. On your machine: the checks and the query above.

## Notes
- No schema change; account and video deletion already cascade to `video_lemma_counts`.
- Lemma case is spaCy's (nouns capitalised). Word statuses (B5) must key on the same form.
