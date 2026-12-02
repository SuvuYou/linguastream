# 019 – Tasks

- [x] 1. Contracts: `ProcessingEvent` (queued / step / ready / failed), `PROCESSING_STEPS`, error codes, `processingEventsRoute`, `retryTrackRoute` (`packages/contracts/src/processing.ts`).
- [x] 2. Redis in `compose.yaml` (AOF on); `REDIS_URL`, `TEST_REDIS_URL` in `.env.example`; `bullmq` and `ioredis` in `apps/api`.
- [x] 3. Queue config, `ProcessingQueue` (enqueue, requeue), `ProcessingRepository`.
- [x] 4. `TrackProcessor` (steps, resume, retryable vs final failure, events) and the `parse` step.
- [x] 5. Worker entry point (`src/worker.ts`, `WorkerModule`, start-up sweep of pending tracks); `dev:worker` / `start:worker`; root `pnpm dev` starts both.
- [x] 6. API: enqueue after a new capture; SSE `GET /api/processing/events`; `POST /api/tracks/:trackId/retry`.
- [x] 7. Tests: unit (parse, processor, API with fakes), Postgres (repository), Redis (queue → worker → events).
- [x] 8. Docs and D-100.
- [x] 9. On the dev machine: `pnpm install`, `docker compose up -d`, `TEST_REDIS_URL` in `.env`, then `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration`.
- [x] 10. By hand: send a video from the extension and watch the worker log and `tracks` / `lines`.

## Notes
- F-12 (unpunctuated track through the LLM step) moves to card [8]; it tests normalisation, not the queue.
- `msgpackr-extract` (an optional native speed-up of BullMQ's message encoding) is set to not build in `pnpm-workspace.yaml`; BullMQ falls back to plain JS.
- The SSE stream goes through Next.js's `/api/*` rewrite in development. Card [12] checks that events arrive without buffering.
