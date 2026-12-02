# 023 – Tasks

- [x] 1. `readCues` shared by `parse` and `normalise`; tokens with start times, lines and bracket tags (pieces without a space between segments are glued).
- [x] 2. Alignment, salvage, safety net (ported from `spike-002-punctuation-2.zip`); join rule behind `VerbLexicon` (off).
- [x] 3. Chunked model punctuation with retry note, salvage, failure handling and spend-cap checks; `GeminiClient` takes a system instruction, temperature and a 90 s timeout.
- [x] 4. `normalise` step; `saveNormalisation` (one `UPDATE … FROM unnest(…)` for all lines plus the track's edit list, in a transaction).
- [x] 5. Migration `20261127013000_track_normalisation`.
- [x] 6. Tests (unit, Postgres); smoke run of the worker on a punctuated and an unpunctuated track.
- [x] 7. On the dev machine: `pnpm db:migrate`, `pnpm --filter @linguastream/db db:generate`, then the checks; F-12 with an unpunctuated track.

## Notes
- Word timings: auto tracks have one per word (`tOffsetMs`); uploaded tracks only per line, so their words share the line's start time and the safety net can only split at line starts.
- Smoke run without a Gemini key: the unpunctuated test track came out `partial` (the model couldn't be reached) with 3 safety-net splits for 120 words, and the job still finished `ready`.
- F-12 by hand (2026-11-27): an unpunctuated video ("Für DIESES Video habe ich 16€ ausgegeben!") fit one chunk; both answers changed words, so the chunk was salvaged (157 edits kept), 23 sentences, longest 36 words. Better than the captured text but far from perfect; most remaining errors come from the captions themselves (misheard words, D-076). Retrying rejected chunks in smaller pieces (left out by D-084) is the next lever if salvage keeps leaving gaps.
