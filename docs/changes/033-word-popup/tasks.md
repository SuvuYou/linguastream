# 033 – Tasks

- [x] 1. `lib/watch/words.ts`: status cycle and labels, `statusOf`, `isWorthLearning`, `splitToken`.
- [x] 2. `hooks/useWords.ts`: `useWordStatuses` (word pack), `useWordLookup`, `useSetWordStatus` (optimistic, rollback, toast).
- [x] 3. `SubtitleLines`: clickable, coloured words, right-click cycle, "Paused while you read" chip; `TranscriptLine`: status text colour.
- [x] 4. `WordPopup` + `StatusPicker`; `useWordPopup` in `WatchScreen` (pause/resume, live region).
- [x] 5. Mocks: `fixtures/words.ts`, `handlers/words.ts` (group `words`), fixture lines get lemmas.
- [x] 6. Tests; docs, D-114.
- [x] 7. On your machine: the checks below.

## On your machine
1. `pnpm lint && pnpm typecheck && pnpm test`.
2. With mocks (`NEXT_PUBLIC_API_MOCKS=all`): open a mock video at `?t=10000`, click "Hafen", change its status, right-click "ruhig".
3. Without mocks, on a real video (dictionary imported): words colour once the word pack loads; click a word while playing → it pauses, the popup shows the gloss; close → it plays again; reload → statuses stay.

## Notes
- A new account sees every counted word as unknown (coral) until the placement step (Q-05) or statuses are set; that's expected.
- Subtitle words are rendered from `line.words` joined by single spaces, so the video shows the token text, not `line.text`.
