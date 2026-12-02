# 047 – Coverage and ranked word list per video (backend)
Status: done
Roadmap step: C3 (Trello Essential card [5]; feature review #32, differentiator 3). The screen is card [6].

## Problem
Nothing tells the learner how much of a video they already understand, or which of its words are worth learning first. The data exists: `video_lemma_counts` (D-111, names and lone particles left out), statuses in `vocabulary_words`, ranks in `lemma_frequencies`, and the word pack (`GET /api/videos/:videoId/words`) already carries every counted lemma with count, rank, gloss and status.

## Goal
- **Coverage = share of word uses**, weighted by count, in three groups:
  - known: `known` and `ignored`;
  - learning: `learning`;
  - unknown: `unknown`, and every lemma without a status row (compounds and words missing from the dictionary included, D-055).
- **Library list:** each video in `GET /api/videos` gets `coverage: { known, learning, unknown }` (word-use counts) for the signed-in user, or `null` while the video has no lemma counts. One query for the page.
- **Watch page:** no new endpoint. Shared helpers in `@linguastream/contracts`, used by the screen in [6]:
  - `coverageOf(words)` → the same three counts from the word pack;
  - `rankBands(words)` → the video's words in bands of 500 by rank (1–500, 501–1 000, …), most used in the video first within a band, then a "not in the frequency list" group.
- A status change shows up in both on the next fetch (the word pack is already invalidated on status changes).

## Out of scope
- The Words tab, the coverage bar and the library card chip (card [6]).
- Known-% on YouTube (card [20], D-024).
- Splitting compounds (Q-18).

## Acceptance criteria
- [x] Contract tests for `coverageOf` and `rankBands` (grouping, band edges 500/501, unranked group, ordering).
- [x] Repository test (Postgres): coverage per video on a library page; ignored counts as known; missing rows count as unknown; only the user's own statuses (`user_id` in the query); `null` without lemma counts.
- [x] Integration test: `GET /api/videos` returns `coverage`.
- [x] Mocks: library fixtures carry `coverage`.
- [x] Docs: vocabulary in `features/target/`, word data in `architecture-target/`, a decision, the Essential queue.

## Decisions (answered 2026-12-02)
1. Coverage by word uses, not distinct words.
2. Known + ignored count as known; learning and unknown are their own groups.
3. The watch page reuses the word pack; only the library list gets a server-side number.
