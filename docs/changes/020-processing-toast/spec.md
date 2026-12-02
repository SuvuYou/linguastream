# 020 – Processing progress toast
Status: done
Roadmap step: B2 (Trello Core card [12], feature review #15)

## Problem
Since change 019 a transfer is processed in the background and `GET /api/processing/events` streams its progress, but nothing in the web app listens. After sending a video the user can't tell whether it's being prepared, done, or failed.

## Goal
- On every signed-in page (library, decks, study, watch), a toast per video being processed, as in the Theme Studio: floating glass, spinner and "Preparing “title”", four bars with the stages **Sentences** (parse, normalise) · **Words** (analyse) · **Translating** (translate) · **Ready** (index).
- **Queued:** "Waiting to prepare “title”".
- **Ready:** check icon, "Open video" link to `/watch/:videoId`; the toast hides after 8 s.
- **Failed:** stays until closed, with a message per error code; **Retry** (`POST /api/tracks/:trackId/retry`) only where a retry can help (`internal`); a failed retry says so.
- Several videos: one toast each, stacked, at most 3 visible plus "+N more". Every toast has a close button.
- Bottom left on dashboard pages; bottom right on the watch page, so it doesn't cover the player controls.
- Events come from one `EventSource` per tab (`lib/api/processing-events.ts`), validated against the `ProcessingEvent` contract. The browser reconnects by itself; the stream starts with the current state (019).

## Out of scope
Refreshing the library list when a video is ready (the library still reads the legacy model until B1), a notification sound, per-step percentages.

## Acceptance criteria
- [x] Toast states queued / step / ready / failed, retry and close, stacking.
- [x] MSW group `processing` plays a run that succeeds and one that fails at translation and succeeds after Retry.
- [x] Tests; `pnpm lint && pnpm typecheck && pnpm test` pass.
- [x] By hand against the real API: send a video from the extension and watch the toast (also checks that SSE isn't buffered by the Next.js rewrite).
- [x] Docs: `features/target/processing.md`.

## Decisions
1. All signed-in pages.
2. One toast per video, stacked.
3. Ready hides after 8 s; failed stays until closed.
