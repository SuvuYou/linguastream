# 045 – Current spoken word and hover translation
Status: done
Roadmap step: C1 (Trello Essential card [3]; feature review #16)

## Problem
- Words are already coloured by status in the video subtitles and the transcript (change 033). What card [3] still asks for is missing:
  - **Current spoken word:** nothing marks which word is being said. Each word's start time is stored (`lines.words[].start_ms`, from the caption track), but `LineWord` in `packages/contracts/src/watch.ts` doesn't send it.
  - **Hover translation:** in the transcript, the only way to see what a word means is the popup on the video subtitles.
- Hand-made captions have no per-word timing: every word of a cue carries the cue's start time.

## Goal
- **Contract:** `LineWord` gains `start_ms`.
- **Timing:** a pure helper gives each word of a line its start time. Where several words share one start (hand-made captions, or a cue that wasn't split), their times are spread across the span up to the next distinct start (or the line's end) in proportion to their length.
- **Current word mark:** in the video subtitles (accent underline, as in the design's reading screen) and in the transcript's current line (same mark). It follows the playback clock; it is shown only while the line is current and the video is playing or paused inside the line. With subtitles blurred or hidden, the mark follows that track's visibility.
- **Hover translation in the transcript:** pointing at a word for ~300 ms shows a small tip, "word · translation", in the design's tooltip style. The text is your own translation of the word ("use for all meanings", `own_translation`) when you have one, otherwise the word pack's gloss. Words without either show no tip. The word pack gains `own_translation` per word; no new requests on the watch page.
- Keyboard and touch: the transcript line stays one button (Enter/click seeks). The tip is a pointer convenience; the same text is reachable through the popup on the video subtitles.

## Out of scope
- Clicking words in the transcript to open the popup.
- Sense-specific translations (`sense_translations`) in the tip; the sense of each occurrence isn't in the pack.
- Word colour settings (card [4]).

## Acceptance criteria
- [x] Contract tests (`LineWord.start_ms`, `PackWord.own_translation`); API: lines endpoint sends `start_ms`, word pack sends `own_translation` (repository on Postgres, route).
- [x] Unit tests for the timing helper: timed words, a run of equal starts, a whole line with one start, the last word up to the line's end.
- [x] Web tests: the current word moves with the clock in the subtitles and the transcript; no mark outside the current line; hover shows your translation, then the gloss, and nothing for a word without either; blurred and hidden tracks.
- [x] Look at the rendered watch page with mocks; the Subtitles Win rule holds (the mark is no brighter than the subtitle text).
- [x] Docs: watching and vocabulary rows in `features/target/`, Essential queue [3], a decision for the estimate and the hover text.
- [x] On your machine: an auto-captioned video and a hand-captioned one; the mark follows the speech; hover in the transcript.

## Decisions (answered 2026-12-02)
1. **Where:** the current word is marked in the video subtitles and the transcript.
2. **No word timing:** estimated by spreading the time by word length. Changed after trying it: hand-made captions get no mark (D-128).
3. **Hover text:** your own translation, otherwise the dictionary gloss.
