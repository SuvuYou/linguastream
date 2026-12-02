# 021 – Tasks

- [x] 1. `VideosRepository`: video with the shown track (newest ready, else newest), line count, ready translation in the user's native language; lines in a window with their translation.
- [x] 2. `VideosController`: `GET /api/videos/:videoId`, `GET /api/videos/:videoId/lines` (contracts from 016), 404 for other users' videos.
- [x] 3. Tests: API with a fake repository; repository on Postgres.
- [x] 4. Docs.
- [x] 5. `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration`; by hand: send a video, open it from the toast, without `watch` in `NEXT_PUBLIC_API_MOCKS`.

## Notes
- The card mentions "the time-window index": D-097 rejected a separate index (the window query already takes 0.16 ms through the `(track_id, index)` unique key), so there is no migration.
- "With words" from the card waits for the word cards ([18]–[20]), which extend the `Line` contract.
