# 048 – Words tab, word uses in this video, coverage on library cards
Status: done
Roadmap step: C3 (Trello Essential card [6]; feature review #32). Data from change 047 (D-134). Design: Theme Studio, "Subtitles + Words".

## Problem
Coverage and the rank bands exist as data (change 047) but nothing shows them. Word details show the clips a word was saved with, not where it is used in the video being watched.

## Goal
- **Words tab** in the watch sidebar, next to Transcript (only once the word pack has words):
  - top: known % by word uses (D-134), a known / learning / unknown bar by word uses, and under it the number of distinct words in each group;
  - a rank colour key (worth learning, known, rare – the `Rank` colours, D-089);
  - the rank bands of 500 (`rankBands`), each with its word count; a row shows the rank, the word in its status colour, the short gloss and how often it is used in the video. "Not in the frequency list" last.
  - Status changes recolour the list and the numbers (the word pack is refetched).
- **Clicking a word** opens word details for it, looked up at its first use in the video. Back returns to the Words tab.
- **Word details** get an "In this video" list: every line where the lemma is used, with its time; clicking one seeks there. The saved clips ("Saved from") stay as they are; the whole-library list comes with cards [10]/[11].
- **New route** `GET /api/videos/:videoId/words/:lemma/uses` → the uses on the newest ready track (line index, word position, start time, line text), in order. Only the user's own video (404 otherwise); found through `lines.lemmas`.
- **Library cards:** a thin known / learning / unknown bar along the bottom of the thumbnail, labelled with the known % (by word uses); nothing while `coverage` is `null`.

## Out of scope
- Every place the word appears across the library (cards [10]/[11]).
- Changing statuses from the list rows.
- Subtitle show / blur / hide per track (also in that design screen; already built).

## Acceptance criteria
- [x] Contract and integration tests for the uses route; repository test (Postgres) including another user's video.
- [x] Component tests: Words tab numbers and bands from a fixture; click opens details and back returns to Words; "In this video" seeks; library card bar and label, none without coverage.
- [x] Mocks for the uses route.
- [x] Screenshots of the tab and the card checked against the design.
- [x] Docs: watching, vocabulary, word lookup and library in `features/target/`; `architecture-target/word-data.md`; the Essential queue.

## Decisions (answered 2026-12-02)
1. The counts under the bar are distinct words; the % and the bar are word uses.
2. A row opens word details (at the word's first use); details list the uses in this video.
3. Details keep the saved clips; whole-library places wait for [10]/[11].
4. Library cards show a thin three-colour bar with the known %.

## Revision after review (2026-12-02, D-136)
- No rank numbers, glosses or per-band counts; words are chips in their status colour.
- Status colour dots on the three counts under the coverage bar (learning included).
- Rank bands collapse (open by default when they hold words to learn), with a small status bar; inside, words grouped by uses: 10+, 3–9, 1–2.
- A word opens the subtitle word popup at its first use; Details opens word details.
- Second review (D-137): bands of 500 up to 4 000, 1 000 up to 8 000, 2 000 up to 16 000, then 16 001+; all bands closed at first; chips with small padding and no default background.
