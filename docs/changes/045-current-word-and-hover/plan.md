# 045 – Plan

## Approach
- **API:** `linesInWindow` maps `start_ms` from the stored words into `LineWord`. `WordPackService` reads `own_translation` for the pack's lemmas through a new `VocabularyRepository.ownTranslations(userId, language, lemmas)` and sends it as `PackWord.own_translation`.
- **Timing:** `lib/watch/word-timing.ts` – `wordStarts(line)` returns a start per word: runs of equal starts are spread to the next distinct start (or `end_ms`) by length; `currentWord(starts, ms)` is the last word started at `ms`.
- **Subtitles:** `SubtitleLines` selects the current word with `useClockValue` (re-renders once per word, not per frame) and underlines it (accent, 3 px, offset as in the design). The underline sits on the word's own element, so blur and hide apply to it.
- **Transcript:** `TranscriptPanel` selects the current word of the current line the same way and passes it only to that line, so other lines (memoised) don't re-render. `TranscriptLine` renders every word with a lemma as its own span (status colour optional) carrying `data-lemma`, plus the underline on the current one.
- **Hover tip:** one tip per transcript, not one per word: `useHoverTip` listens to pointer events on the list (delegation), waits 300 ms on a `data-lemma` span, then shows a tip in a portal at the span's position ("word · translation"); it hides on leave, scroll and line clicks. Text from a `lemma → translation` map built from the word pack (`own_translation ?? gloss`). `useWordStatuses` keeps returning statuses; a sibling selector on the same pack query returns the map.
- Style from the design (`.read`, `.hovertip`): accent underline; tip `bg-raised-2`, radius 10 px, `shadow-tip`, 13 px medium.

## API changes
- `LineWord.start_ms: number` (int, ≥ 0); `PackWord.own_translation: string | null`.

## Files touched
- `packages/contracts/src/watch.ts`, `words.ts` (+ tests).
- `apps/api/src/videos/videos.repository.ts`; `apps/api/src/dictionary/word-pack.service.ts`; `apps/api/src/vocabulary/vocabulary.repository.ts` (+ tests).
- `apps/web/lib/watch/word-timing.ts` (new), `hooks/useWords.ts`, `hooks/useHoverTip.tsx` (new), `components/features/watch/SubtitleLines.tsx`, `TranscriptPanel.tsx`, `TranscriptLine.tsx`, `WatchScreen.tsx` / `useWordPopup.tsx` (pass the map), mock fixtures.

## Risks
- Every fixture and test that builds a `LineWord` needs `start_ms`.
- The per-word span count in the transcript grows (all lemma words, not only coloured ones); the list is already windowed by time.

## Tests
- Contract and API tests; timing helper; subtitles and transcript current word with a fake clock; hover tip with fake timers (shows after 300 ms, your translation first, hides on leave); blur/hide.
