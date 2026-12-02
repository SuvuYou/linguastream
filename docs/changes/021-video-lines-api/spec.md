# 021 – Serve a video and its lines in time windows
Status: done
Roadmap step: B4 (Trello Core card [15])

## Problem
The watch page (016) reads `GET /api/videos/:videoId` and `GET /api/videos/:videoId/lines` through contracts written in 016, but neither route exists, so it only works with mocks. Since 019 a sent video has lines in Postgres.

## Goal
- `GET /api/videos/:videoId` → `VideoDetail` for the signed-in user's own video; 404 for anyone else's or an unknown id.
  - **Track shown:** the newest `ready` track of the video, otherwise the newest track (so `pending` / `processing` / `failed` show their state on the page).
  - **Translation:** the track translation in the user's native language, if it is `ready`; otherwise `translation_language: null` and every line's `translation: null`. (Nothing writes translations until card [10].)
- `GET /api/videos/:videoId/lines?from_ms&to_ms` → the lines of that track whose `start_ms` is in `[from_ms, to_ms)`, by index, with their translation. The window limit (10 min) is in the contract. No track → empty list.
- Every query is scoped by `user_id` (through `videos.user_id`). No new index: D-097 measured the window query at 0.16 ms through the `(track_id, index)` unique key.

## Out of scope
Word data per line (cards [18]–[20] extend the line contract), the library list (still the legacy model), choosing between several tracks.

## Acceptance criteria
- [x] Both routes behind auth (401), input validated (400), other users' videos 404.
- [x] Repository tested on Postgres (track choice, translation, window bounds, user scoping).
- [x] A video sent from the extension opens at `/watch/<videos.id>` (also from the toast's "Open video") with its real lines.
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass.
- [x] Docs: `features/target/watching.md`, Core queue item 16/17, `architecture-legacy/overview.md`.
