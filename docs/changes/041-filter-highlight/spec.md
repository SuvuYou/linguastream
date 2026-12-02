# 041 – Highlight the filter term in transcript lines
Status: done
Roadmap step: B4 (Trello Core card [30], follow-up to change 016; D-123)

## Goal
- While the transcript filter has a term, every match in a line and in its translation is marked: a neutral chip (`bg-foreground/15`, `rounded-xs`, semibold), case-insensitive, all matches, not overlapping (`matchRanges` in `lib/watch/lines.ts`).
- Words keep their status colour inside the chip; a match across several words is one chip. Blurred tracks stay blurred.
- No backend.

## Acceptance criteria
- [x] `matchRanges` tests; watch-page tests for marks in the line, the translation and inside a coloured word.
- [x] On your machine: open a video, filter for a word, check the chips on a normal and on the current line.
