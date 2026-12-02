# 025 – Library on the new data model, redesigned
Status: done
Roadmap step: B4 (Trello Core card [32]; D-087, D-089, D-091; D-103, superseded by D-105)

## Problem
`/dashboard/personal` still rendered the legacy `PersonalLibraryPage`, which reads the old `MediaContent` model. Videos sent from the extension (changes 014–015) never appeared there; the only way to open one was the processing toast's "Open video".

## Goal
- **`GET /api/videos?page&q`** (contract `listVideosRoute` in `packages/contracts/src/library.ts`): the signed-in user's videos, newest first, 24 per page (`page` is 0-based). Each item: id, YouTube id, title, channel, length, added date, and the track the watch page would use (newest ready track, else the newest track) with its status, finished steps and error code. `q` (max 100 characters) searches title and channel, case-insensitive. Scoped by `user_id` like every other query.
- **Library page rebuilt** in the Theme Studio look: heading and search field, a grid of video cards (`minmax(240px, 1fr)`, gap 16, one column on phones), a pager of 24.
  - A card shows the YouTube thumbnail (a tinted placeholder with the title's first letter if it fails to load), the length, the title (two lines), the channel and when it was added. The whole card opens `/watch/[videoId]`.
  - Waiting / preparing cards show a spinner and the stage ("Translating 60%"), failed cards show the reason and, when a retry can help, a **Try again** button (`POST /api/tracks/:trackId/retry`).
  - Live: the page listens to the same processing events as the toasts (one shared `EventSource`). Step events update the card; queued, ready and failed events reload the list, so a newly sent video appears on its own.
  - Search and page live in the URL (`?q=…&page=2`), so the back button from the watch page returns to the same view.
  - Empty library, no search results, a page past the end and a load error each get a message.

## Out of scope
- Delete from the library, the "More actions" menu, the type filter (YouTube / subtitle files), sort, "% words known" (needs word statuses, B5), "N saved" and "watched yesterday" (need connections and watch history).
- Removing the legacy library code: listed in tasks.md for you to delete.

## Acceptance criteria
- [x] Contract with tests; API route with tests (controller with fakes, repository on Postgres: user scoping, ready-track rule, error code mapping, paging, search).
- [x] Library page on mocks: preparing, failed with retry, live events, search, paging, empty states, load error; tests.
- [x] Screenshots at 1440 px and 390 px.
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass.
- [x] Docs: target and legacy library, Core queue, architecture overview, D-103, D-105.
- [ ] By hand on your machine: sent videos appear in the library; a failed one can be retried from its card.

## Decisions
1. First no YouTube thumbnails before consent (D-103), then thumbnails like the player: freely in the private instance, behind the consent prompt once it exists (D-105).
2. Paging by page number (pages of 24) rather than a cursor: a private library has at most a few hundred videos, and numbered pages match the design's pager.
