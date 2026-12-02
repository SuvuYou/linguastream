# 014 – Accept captures: `POST /api/captures` with all checks
Status: done
Roadmap step: B1 (Trello Core card [4])

## Problem
The extension holds a caption track (change 013) but the API has nowhere to send it. `videos` and `tracks` exist in the schema (change 006: raw json3 as bytes, content hash, processing version, status) but nothing writes them. The checks the decisions require before anything is stored aren't built: hash lookup per user (D-070), embeddability (D-027), the video-ID blocklist (D-036; no music check, D-099), minimum extension version (`security.md` item 5), and a repeat transfer being the same job (D-022).

## Goal
Two routes the extension's transfer button (card [5]) will call, with the extension's bearer token:

1. `GET /api/captures/lookup?youtube_video_id&youtube_track_id&hash` → `{ status: "new" }`, `{ status: "exists", video_id }` or `{ status: "blocked" }`. Looks only at the caller's own tracks (D-070).
2. `POST /api/captures` with the video's metadata and the raw json3 track:
   - extension older than `MIN_EXTENSION_VERSION` (header `X-Extension-Version`) → `426 { error }`;
   - video on the blocklist → `451 { error }`;
   - `playable_in_embed: false` → `422 { error }` (D-027; only an explicit `false` counts, D-072);
   - not json3, or over 5 MB → `400` / `413`;
   - otherwise upserts the user's `videos` row, stores the track gzipped with the SHA-256 computed **on the server**, status `pending`, and answers `201 { video_id, track_id, status }`;
   - the same user, video, track and hash again → `200` with the existing ids, nothing stored twice (D-022).

## Design
- Contracts (`packages/contracts/src/captures.ts`): `lookupCaptureRoute`, `createCaptureRoute`. Body: `video { youtube_video_id ≤ 20, title ≤ 300, channel_name?, duration_ms?, playable_in_embed? }`, `track { language ≤ 20, kind: "asr" | "manual", raw_json3 ≤ 5 M chars }`. `youtube_track_id` is YouTube's `vssId` form, derived from language and kind (`.de`, `a.de`).
- `apps/api/src/captures/`: controller, service, repository (Prisma, `user_id` in every query), `@RateLimit(10)` on create. `/api/captures` added to `LARGER_BODY_LIMITS` (8 MB: escaping inside the JSON string can grow the track).
- `PROCESSING_VERSION = 1` in the service; card [6] reads it.
- Blocklist: new table `blocked_videos (youtube_video_id primary key, reason, created_at)`. No user data, so not part of account deletion. Entries are added by hand (SQL) until there's an admin screen. Migration created with `pnpm db:migrate --name blocked_videos`.
- Env: `MIN_EXTENSION_VERSION` (default `0.1.0`).
- No processing yet: tracks stay `pending` until card [6] enqueues them.
- Nothing logs the track or the title.

## Spike gaps
- **F-11:** same hash across reloads (2026-11-26); other browser and next day pending. The lookup uses the raw file's hash; if F-11 later shows changing bytes, the cost is a second upload and a second processing run, not wrong data.
- **F-03** (video that forbids embedding): needs the extension to read the player response, which it does in card [5]. Moves to [5].

## Out of scope
- The transfer button, reading title, category and `playableInEmbed` in the extension → card [5].
- Enqueuing processing → card [6]; quotas and spend cap → card [7].
- Any music check (D-099); an admin screen for the blocklist; deleting stored copies of a newly blocked video.

## Acceptance criteria
- [ ] Lookup: new / exists / blocked; never sees another user's tracks (test with two users).
- [ ] Create: 201 with ids; row values (gzipped bytes decompress to the sent text, hash computed on the server, status pending, vssId-style track id).
- [ ] Repeat: 200 with the same ids, one row.
- [ ] 426 old extension or missing header; 451 blocked; 422 `playable_in_embed: false`; 400 not json3 or bad body; 413 over the limit; 401 without auth; 429 over 10 a minute.
- [ ] Repository tests against real Postgres (`pnpm --filter @linguastream/api test:integration`, reusing `packages/db`'s test database setup) for the upsert and the per-user lookup; controller tests with the repository faked.
- [ ] No track text in logs.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass.
- [ ] Docs: capture feature (transfer → 🟡, blocklist → 🟡), Core queue items 5 and 7, `architecture-target/capture-flow.md`, `security.md` item 5, data model docs (`blocked_videos`).

## Decisions
1. Version check by header `X-Extension-Version` against `MIN_EXTENSION_VERSION`, answered with 426.
2. Blocklist as a table, edited by SQL for now.
3. Embeddability comes from the extension; the server refuses an explicit `playable_in_embed: false`.
4. F-03 moves to card [5].
5. No music check (D-099).
