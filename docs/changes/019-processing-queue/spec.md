# 019 – Processing queue: BullMQ job, retries, SSE progress
Status: done
Roadmap step: B2 (Trello Core card [6], queue item 6; finishes queue item 7 "store and enqueue")

## Problem
`POST /api/captures` stores a track as `pending` (change 014) and nothing happens after that. There is no Redis, no queue, no worker, and no way for the web app to see progress. Every processing card ([8]–[11]) and the progress toast ([12]) need this first.

## Spike gaps (card says "close F-12–F-15 first")
- F-13 and F-15 were moved to development on 2026-11-20 (checked on real transfers; built as a switch in [10]). F-14 is done (spike 004).
- F-12 (an unpunctuated track through the LLM step) is still open, but it tests normalisation, so it belongs to card [8], not to the queue. Proposed: move it there.

## Goal
- **Redis** in `compose.yaml` (Redis 7, AOF persistence on, D-049), `REDIS_URL` in `.env`.
- **Enqueue:** a new track (`created: true`) gets one `process-track` job whose data is `{ trackId }` only (D-049: IDs, never transcript text). Job id = track id, so the same track can't be queued twice.
- **Worker:** a separate process (second entry point of `apps/api`). Runs the steps in order and records each one. Step names (shared with [12] through a contract): `parse` → `normalise` → `analyse` → `translate` → `index`. Only the steps that exist run; the others are skipped until their card lands ([8]–[11]).
- **`parse` step:** json3 cues → `lines` (start, end, text), so a transfer ends as a `ready` video with raw lines. [8] rewrites the lines into sentences.
- **Track state in Postgres** stays the source of truth: `status` (`pending` → `processing` → `ready` / `failed`), `progress`, `error_code`. The worker writes it; the API reads it.
- **Retries:** 3 attempts with exponential backoff; a retry resumes at the failed step. Then `failed` with an error code (never a message containing transcript text). Errors a retry can't fix fail at once.
- **Retry by the user:** `POST /api/tracks/:trackId/retry` re-queues a failed track of that user.
- **SSE:** `GET /api/processing/events` streams the signed-in user's processing events (`step`, `ready`, `failed`). The stream starts with the current state of the user's unfinished tracks, so a reconnect doesn't lose anything.
- **Privacy:** completed jobs removed right away, failed jobs after 7 days; job data and failure reasons hold IDs and codes only. Deleting a user leaves at most job IDs for tracks that no longer exist; the worker treats a missing track as done.

## Out of scope
The step contents ([8]–[11]), quotas and the spend cap ([7]), the toast ([12]), a queue dashboard.

## Acceptance criteria
- [x] Contracts for the events and the retry route, with tests.
- [x] A new capture is queued; a duplicate isn't; a capture is stored even when Redis is down.
- [x] The worker parses a track into lines and marks it ready; a broken track fails with a code; retries resume.
- [x] SSE: current state first, then live events, only the user's own; retry: 202 / 404 / 409.
- [x] Unit tests; Postgres and Redis tests in `test:integration`; `pnpm lint && pnpm typecheck && pnpm test` pass.
- [x] Docs: target and legacy processing, capture flow, architecture overview, queue items 6 and 7, decision D-100.

## Decisions
1. I build it and explain the BullMQ parts in `how-it-works.md`.
2. The worker runs as a separate process.
3. A retry resumes at the failed step.
4. The first real step, `parse`, is part of this change.
5. F-12 moves to card [8].
