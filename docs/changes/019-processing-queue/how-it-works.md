# 019 – How the processing queue works

A walk through the BullMQ parts of change 019, in the order a transfer goes through them. File paths are under `apps/api/src/processing/` unless noted.

## The pieces

| BullMQ piece | What it is | Where |
|---|---|---|
| **Redis** | Where BullMQ keeps everything: waiting jobs, the job currently running, failed jobs, and an event stream. Runs in `compose.yaml` with AOF on, so jobs survive a Redis restart. | `compose.yaml` |
| **Queue** | A producer handle: `queue.add(name, data, options)` writes a job into Redis. It doesn't run anything. | `processing-queue.ts` (API), `processing-worker.ts` (start-up sweep) |
| **Worker** | A consumer: it takes jobs from Redis one by one (here 2 at a time) and calls a function for each. A thrown error marks the attempt failed. | `processing-worker.ts` |
| **Job** | One unit of work, stored as a Redis hash: name `process-track`, data `{ trackId }`, options, progress, attempts. | `queue-config.ts` |
| **QueueEvents** | A listener on Redis's event stream for the queue: `progress`, `completed`, `failed`, … for every job. Lets a different process (the API) see what the worker does. | `processing-events.ts` |

Every class opens its own Redis connection. `Worker` and `QueueEvents` use blocking Redis commands (they wait for new data), which is why their connection has `maxRetriesPerRequest: null`. The API's `Queue` uses `enableOfflineQueue: false` instead, so `add()` fails at once when Redis is down rather than hanging the capture request (`queue-config.ts`).

## 1. A capture becomes a job

`CapturesService.create` stores the track (`pending`) and calls `ProcessingService.enqueue`, which calls:

```ts
queue.add("process-track", { trackId }, { attempts: 3, backoff: { type: "exponential", delay: 10_000 }, jobId: trackId, removeOnComplete: true, removeOnFail: { age: 7 days } });
```

- **Data is the track ID only** (D-049). The worker reads everything else from Postgres. Nothing from the transcript ever sits in Redis.
- **`jobId: trackId`** makes `add` idempotent: adding a job whose ID already exists does nothing. A double click, a retry of the HTTP request, or the start-up sweep can't queue a track twice.
- **`removeOnComplete`** deletes finished jobs right away; **`removeOnFail`** keeps failed ones 7 days for debugging.
- If Redis is down, `add` throws; `enqueue` logs it and the capture still answers 201. The track stays `pending` and the worker picks it up when it starts (`enqueuePending`).

## 2. The worker runs it

`src/worker.ts` starts a Nest *application context* (no HTTP server) with `WorkerModule`. `ProcessingWorker.onModuleInit` creates the `Worker`:

```ts
new Worker("processing", (job) => processor.process(job), { connection, concurrency: 2 });
```

BullMQ moves a job from *waiting* to *active*, calls the function, and when it returns, to *completed*. If it throws, the attempt counts as failed (see 4).

`TrackProcessor.process` (`track-processor.ts`):
1. Loads the track. Gone (account deleted) or already `ready` → return; the job completes and nothing happens.
2. Sets `status = processing`.
3. Runs the steps from `track.progress` on. Before each step it publishes a `step` event; after it, it writes `progress = index + 1`. Steps without a handler yet (`normalise` … `index`) are skipped but still counted.
4. Sets `ready` and publishes `ready`.

Postgres is the source of truth for state; Redis only carries the work and the events.

## 3. Progress reaches the browser

The worker and the API are different processes, so the worker can't call the API. Instead:

1. The worker calls `job.updateProgress({ user_id, event })`. BullMQ stores it on the job and appends a `progress` entry to the queue's event stream in Redis.
2. In the API, `ProcessingEvents` holds one `QueueEvents` and turns every `progress` entry into an RxJS `Subject` value.
3. `forUser(userId)` filters that subject to the user's events and adds the video title from Postgres (titles stay out of Redis).
4. `GET /api/processing/events` (`processing.controller.ts`) is a Nest `@Sse` route: it returns an `Observable<MessageEvent>`, and Nest writes each value as `event: processing` / `data: {...}`. A comment line every 25 s keeps proxies from closing an idle connection.

When a browser connects (or reconnects), it first gets the current state of the user's unfinished tracks from Postgres, then the live events. `withCurrentState` subscribes to the live events *before* loading that state and holds them back until it's sent, so nothing that happens in between is lost.

## 4. Failures and retries

- **Retryable error** (database blip, later an API timeout): the processor rethrows. BullMQ waits (10 s, then 20 s: exponential backoff) and runs the job again, up to 3 attempts. Because finished steps are recorded in `progress`, the next attempt starts at the failed step.
- **Last attempt, or an error a retry can't fix** (`invalid_track`, `empty_track`): the processor sets `status = failed` with the error code and publishes `failed`. For the unfixable kind it throws BullMQ's `UnrecoverableError`, which skips the remaining attempts.
- **Error messages are codes only** (`ProcessingError`), because BullMQ stores the message as `failedReason` in Redis. Unknown errors become `internal`; the log line names only the error type and code.
- **The user retries** with `POST /api/tracks/:trackId/retry`: the track goes back to `pending` (progress kept), and `ProcessingQueue.requeue` removes the old failed job (same ID, kept for 7 days) and adds a new one.

## Running it

```bash
docker compose up -d          # Postgres and Redis
pnpm dev                      # web, API and worker (turbo runs dev and dev:worker)
pnpm --filter @linguastream/api dev:worker   # only the worker
```

The worker builds into `apps/api/dist-worker` in development, so its watcher doesn't fight the API's over `dist`. In production both come from one build: `node dist/main` and `node dist/worker`.

Look inside Redis while it runs:

```bash
docker compose exec redis redis-cli keys 'bull:processing:*'
docker compose exec redis redis-cli hgetall bull:processing:<track id>   # a failed job: data, failedReason, stacktrace
docker compose exec redis redis-cli xrange bull:processing:events - + COUNT 10
```

## Tests

- `steps/parse-json3.test.ts`, `track-processor.test.ts`: pure logic with fakes.
- `processing.integration.test.ts`: the SSE route and the retry route through the real Nest app, with fake queue and events.
- `processing.repository.db.test.ts` (Postgres) and `processing.redis.test.ts` (Redis, database 15, flushed before each test): `pnpm test:integration`.
