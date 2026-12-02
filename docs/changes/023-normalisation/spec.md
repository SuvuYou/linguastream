# 023 – Normalisation: sentences from caption cues as an edit list
Status: done
Roadmap step: B2 (Trello Core card [8]; D-025, D-064, D-077, D-078, D-081, D-084)

## Problem
Since 019 the `parse` step stores each caption cue as a line with the captured text. Translation ([10]), spaCy ([9]), cards and read-along need sentences: where each sentence ends, correct capitals, and no 500-word walls on unpunctuated tracks.

## Goal
The `normalise` step, after `parse`:
- **Tokens:** the json3 words with their start times and line (cue); bracket tags (`[musik]`, `[ __ ]`) are kept in the text but never sent to the model or counted as words.
- **Punctuated tracks** (≥ 2 sentence ends per 100 words, D-077): YouTube's punctuation stays; no model call.
- **Unpunctuated tracks:** the punctuation prompt from spike 002 on gemini-3.1-flash-lite (fallback 3.5-flash), 1,000-word chunks with 30 words of overlap, temperature 0, 90 s timeout. Edits come from word alignment and are rejected if any word changed (D-064); one retry with a note naming the changed words; a chunk still rejected keeps the punctuation of its unchanged words (D-084). A chunk the model can't answer stays as captured. The spend cap is checked before each chunk; at the cap the rest stays as captured.
- **Join rule** (full stop + lowercase word, D-078/D-081): built and tested behind a `VerbLexicon` interface, **off until card [13]** imports Wiktextract.
- **Safety net** (D-084): any run of more than 40 words without a sentence end is split at the longest pause, at least 10 words in; no visible mark.
- **Stored:** each line's `text` becomes the normalised text (`raw_text` keeps the captured text) and its `words` JSON gets `{ i, text, start_ms, sentence_end? }` per word (spaCy fills in the rest in [9]). The track gets a new `normalisation` jsonb column: version, whether it looked punctuated, the model report (chunks, rejected, failed, salvaged edits, status), join rule on/off, the edit list and the sentence-end word indexes.

## Out of scope
spaCy ([9]), translation ([10]), fixing misheard words (D-076), the verb lexicon ([13]).

## Acceptance criteria
- [x] Alignment, salvage, safety net and join rule tested (ported from spike 002).
- [x] A punctuated track makes no model call; an unpunctuated one is punctuated in chunks; text is never changed except punctuation and case.
- [x] Migration `track_normalisation`; repository tested on Postgres.
- [x] F-12 by hand: an unpunctuated track (e.g. the gaming stream `eR1zYD2SWo0`) ends with sentences and no wall longer than 40 words.
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass.
- [x] Docs: target processing, capture flow, data model, queue item 9.

## Decisions
1. The join rule stays off until [13] provides the verb lexicon.
2. The edit list is stored on the track (`tracks.normalisation`).
