# Commands

pnpm + Turborepo monorepo (change 005). Run from the repository root:

```bash
pnpm install           # all workspaces; packages/db's postinstall runs `prisma generate`
pnpm build             # also needed once after install: apps import packages/* from dist/
docker compose up -d   # local Postgres 17 (compose.yaml); `docker compose down` keeps the data
pnpm dev               # web on :3000, API on :3001
pnpm lint              # turbo run lint
pnpm typecheck         # turbo run typecheck (apps/web uses tsconfig.ci.json)
pnpm test              # turbo run test (vitest run in every workspace)
pnpm test:coverage     # apps/web thresholds: lines/functions/statements 75, branches 70
pnpm test:integration  # packages/db, then apps/api, against real Postgres (needs docker compose up -d)
pnpm --filter @linguastream/db perf -- --seed   # index measurements in linguastream_perf (change 007); without --seed reuses the data
pnpm build
pnpm db:migrate        # prisma migrate dev in packages/db
pnpm db:studio
pnpm db:import-dictionary <kaikki German .jsonl[.gz]> [de_50k.txt]   # dictionary import (D-112), paths relative to where you run it
```

Dictionary files (not in the repo): kaikki.org → German → "All word senses" JSONL (`.gz` works), and `content/2018/de/de_50k.txt` from github.com/hermitdave/FrequencyWords. Re-running replaces the German rows in one transaction; the AI caches stay.

One workspace: `pnpm --filter @linguastream/web test:watch`, `pnpm --filter @linguastream/api dev`.
A second `pnpm lint typecheck test` with no changes is a full Turborepo cache hit (">>> FULL TURBO").

Env vars: `DATABASE_URL` lives in the repo-root `.env` (`/.env.example`); `packages/db/prisma.config.ts` and `apps/web/next.config.ts` load it with dotenv. Everything else the web app reads is in `apps/web/.env.local` (`apps/web/.env.example`). The API loads the root `.env` and `apps/api/.env` (`apps/api/.env.example`: the Firebase Admin variables, same values as the web app, `WEB_ORIGIN`, `GEMINI_API_KEY` and `EXTENSION_ID`). `API_URL` in `apps/web/.env.local` sets where Next.js forwards `/api/*` (default `http://localhost:3001`); `pnpm dev` starts both apps. The extension (`../linguastream_extension`) builds with `pnpm build` there after `packages/contracts` is built here; load `dist/` unpacked. `NEXT_PUBLIC_EXTENSION_ID` in `apps/web/.env.local` is its fixed ID. in `src/load-env.ts`. Next.js reads `.env.local` first, so don't repeat `DATABASE_URL` there. After removing routes, delete `apps/web/.next/`: its generated route types otherwise break the typecheck.

## Integration tests

`pnpm test:integration` runs `packages/db/test/**/*.test.ts` and the API's `*.db.test.ts` / `*.redis.test.ts` against a real Postgres: the Compose one locally, a `postgres:17` service container in CI.
- `TEST_DATABASE_URL` in the root `.env` (copy it from `.env.example`). The name must end in `_test`, or the run stops: the setup wipes that database.
- Before the run: the database is created if missing, then `prisma migrate reset --force` applies every migration fresh.
- Before each test: `resetDatabase()` truncates every table except `_prisma_migrations`.
- Files run one at a time (`fileParallelism: false`) because they share the database, and the workspaces run one after another (`--concurrency=1`): both reset and truncate the same test database, so running them side by side breaks each other's rows. `test` (unit) and `test:integration` are separate so unit tests never need Postgres.

## API mocks (D-087)

Set `NEXT_PUBLIC_API_MOCKS` in `apps/web/.env.local` and restart `pnpm dev`: `all`, or handler groups like `user,watch`. Development only; unmocked routes go to the real API. Mocking `user` also skips the sign-in redirect in `proxy.ts`. Mocked requests show in DevTools > Network as served by the service worker.

Adding a mock for a new screen:
1. Contract in `packages/contracts`: the response schema and `defineRoute({ method, path, response })`.
2. Fixture in `apps/web/mocks/fixtures/`.
3. Handler group in `apps/web/mocks/handlers/<area>.ts` with `mockRoute(route, fixture)`, registered in `handlers/index.ts`.
4. Hook that calls `apiRequest(route)`.

Real spike data (`linguastream-spikes`, e.g. `002-spike/rule/out/4Ja5iJtYOPw-*` and `004-word-data/out/packs/`) goes in `apps/web/mocks/fixtures/local/`, which is gitignored: it contains third-party captions and the repo is public. Not set up yet; it comes with the first screen that needs it (watch page).
