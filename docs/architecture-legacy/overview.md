# Legacy architecture: overview

How the app works **today** (verified against the code at commit `5e043e7`, 2026-11-14; updated 2026-11-24 for the monorepo, change 005, and the removal of the legacy stack, Foundation card [3]). It describes what is in the repo, not what is planned: the plan is in `architecture-target/`. When a change lands, move what it changed out of the target file and update this one.

Everything runs on the developer's machine: the web app, the API, the processing worker, and Postgres, Redis and the spaCy service (`services/nlp`, change 024) in Docker Compose (`compose.yaml`). `apps/api` (NestJS) has global guards for auth (session cookie or bearer ID token, change 008), CSRF (Origin check) and rate limits, Zod input validation from the route contracts and a 100 KB body limit (change 009). It serves `/api/user`, `/api/definition` and the extension sign-in codes (`/api/extension/code`, `/api/extension/token`, change 011) (Gemini, 20/min per user) under the `/api` prefix (change 010); Next.js forwards `/api/*` to it after its own remaining routes (`auth/session`, the `search` and stream placeholders).

```mermaid
flowchart LR
  B[Browser] --> N[Next.js 16<br/>pages + API routes]
  N --> PG[(Postgres 17<br/>Docker Compose, Prisma 7)]
  N --> A[NestJS API]
  A --> PG
  A -- enqueue, QueueEvents --> R[(Redis 7<br/>BullMQ)]
  W[Worker<br/>apps/api src/worker.ts] --> R
  W --> PG
  W -- POST /analyse --> NLP[spaCy service<br/>services/nlp]
  N --> FB[Firebase Auth]
  N --> GM[Gemini API]
  N --> WK[Wiktionary API]
```

**Stack:** Next.js 16 (App Router, mostly client components + TanStack Query), React 19, TypeScript, Tailwind 4 + shadcn/ui, Zustand, Zod, Prisma 7 with `@prisma/adapter-pg`, Postgres 17 and Redis 7 (local, Docker Compose), BullMQ 6, Firebase Auth (client SDK + Admin SDK, 14-day session cookie), YouTube IFrame API, Plyr (kept for uploads, D-066; nothing feeds it a stream right now), Gemini, Wiktionary REST API. pnpm + Turborepo monorepo (`apps/web`, `apps/api`, `packages/contracts`, `packages/db`).

**Watch page:** `/watch/[videoId]` (change 016) reads `GET /api/videos/:videoId` and `GET /api/videos/:videoId/lines` from the API (change 021): the user's own video, its newest ready track, and lines by start time in windows of up to 10 minutes, with translations once card [10] writes them.

**Library and shell (changes 025, 026, 028):** `/dashboard/personal` lists the user's videos from `GET /api/videos` (24 per page, search on title and channel) with each video's processing state; it shares the processing-events connection with the toasts and retries failed tracks from the card, and since change 028 translates (`POST /api/videos/:videoId/translation`, a `translate-track` job) and deletes videos (`DELETE /api/videos/:videoId`) from its menu. Signed-in pages sit under a top bar (`components/layout/TopNav.tsx`) instead of the old sidebar.

**Processing (change 019):** a new capture is queued in BullMQ on Redis (job data: the track ID only). A separate worker process (`pnpm --filter @linguastream/api dev:worker`, started by `pnpm dev`) runs the steps; `parse` (json3 cues → `lines`), `normalise` (change 023: punctuation, sentence ends, edit list on the track), `analyse` (change 024: spaCy through `services/nlp`, lemmas per word and line; corrected against the dictionary, change 043) `translate` (change 027: Gemini, numbered lines with context, into the owner's native language) and `index` (change 030: lemma counts per video) exist, then the track is `ready`. Progress reaches the browser through `GET /api/processing/events` (SSE); failed tracks are retried with `POST /api/tracks/:trackId/retry`. On start the worker re-analyses ready tracks below `ANALYSIS_VERSION` (change 043), then refreshes lemma counts and word data. Details: `changes/019-processing-queue/how-it-works.md`, D-100.

**Not available right now (on purpose):** adding videos (returns with the extension, B1) and library phrase search (`/api/search` returns an empty page until C2).

Conventions that stay (request flow rules): `codebase-guide/conventions.md`.
