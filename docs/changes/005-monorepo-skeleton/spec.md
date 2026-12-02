# 005 – Monorepo skeleton (pnpm + Turborepo, local Postgres)
Status: in progress
Roadmap step: A1 (Trello Foundation card [2])

## Problem
The repository is a single Next.js app managed with npm (`package.json` at the root, `package-lock.json`). The target stack (D-049, D-054, D-085) needs two apps (Next.js web, NestJS API + worker) sharing one Prisma schema and one set of Zod contracts, with the contracts published for the extension (D-039). Local development uses a hosted Neon database (README), but D-090 says everything runs locally until D1. CI installs with npm on Node 20 and still sets Jellyfin variables.

## Goal
A pnpm + Turborepo workspace in which the current app still runs, plus empty places for the API and the shared packages, and a local Postgres that starts with one command:
- `pnpm install` at the root installs everything; `pnpm dev` starts the web app as before.
- `docker compose up -d` starts Postgres; `pnpm db:migrate` applies the existing migrations to it.
- `turbo run lint typecheck test` runs across all workspaces and is a cache hit the second time.

## Scope
1. **Package manager:** npm → pnpm (`pnpm-workspace.yaml`, `packageManager` field in the root `package.json`, `pnpm-lock.yaml`; `package-lock.json` removed).
2. **Layout:**
   - `apps/web` – the current Next.js app moved here unchanged (git mv of `app/`, `components/`, `hooks/`, `lib/`, `helpers/`, `events/`, `types/`, configs, tests). Its `@/*` alias keeps working.
   - `apps/api` – an empty NestJS app (`nest new` minimal: one health route, one test). Not wired to anything yet.
   - `packages/db` – an empty package with its own `package.json` and `tsconfig.json`. The Prisma schema stays with the web app for now (see Decisions needed).
   - `packages/contracts` – an empty package with Zod as a dependency and one placeholder schema with a test, so the build and test pipeline has something to run.
   - Shared compiler options in a root `tsconfig.base.json` (used by `apps/api` and the packages; `apps/web` keeps its Next.js tsconfig). No shared ESLint config yet: web keeps `eslint-config-next`, the API uses `typescript-eslint`.
3. **Turborepo:** `turbo.json` with `build`, `dev`, `lint`, `typecheck`, `test` tasks, `dependsOn: ["^build"]` where needed, outputs declared so caching works.
4. **Local database:** `compose.yaml` at the root with one `postgres` service (pinned major version, named volume, port 5432, credentials only for local use), and a `.env.example` entry with the matching `DATABASE_URL`.
5. **CI:** pnpm + Node 24 (Firebase 12 needs Node ≥ 24.12) (`pnpm/action-setup`, cache), `turbo run lint typecheck test`, Jellyfin variables removed from the env block. Real-Postgres integration tests are card [5], not here.
6. **Claude Code hooks:** `after-edit.mjs` runs ESLint and `vitest related` inside the workspace that contains the edited file, not from the root. `guard.mjs` keeps blocking `pnpm-lock.yaml` (already listed).
7. **Docs in the same change:** `docs/codebase-guide/commands.md` and `layout.md`, the commands in `CLAUDE.md`, the README setup section.

## Out of scope
- Moving the Prisma schema into `packages/db` and importing the client from there; using `packages/contracts` from the web app (card [4]).
- Removing Jellyfin, Meilisearch, DeepL, LibreTranslate, WhisperX, `ml/`, server yt-dlp (card [3]).
- MSW and the mock layer (card [4a]); design tokens (card [4b]).
- Redis (added with BullMQ in B2); NestJS auth and routes (B0).
- Copying data from Neon into the local database.
- Publishing `packages/contracts` to a registry (before B1, D-054).

## Acceptance criteria
- [ ] Fresh clone on Windows: `pnpm install`, `docker compose up -d`, migrate, `pnpm dev` → the library, watch and study pages work against the local database.
- [ ] `turbo run lint typecheck test` passes; the second run reports full cache hits.
- [ ] Coverage thresholds of the web app still pass (lines/functions/statements 75, branches 70).
- [ ] A change in `packages/contracts` re-runs the tasks of the workspaces that depend on it; a change in `apps/web` re-runs only `apps/web`.
- [ ] `apps/api` starts and its health route test passes.
- [ ] Data survives `docker compose down` and `up` again.
- [ ] CI is green on the PR into `development`.
- [ ] The Claude Code hooks still run ESLint and the related tests after editing a file in `apps/web`.
- [ ] No `package-lock.json`; `.gitignore` covers `.turbo/` and the per-workspace build folders.

## Decisions (2026-11-24)
1. **Prisma schema** stays in `apps/web/prisma` for this card; it moves to `packages/db` in card [4].
2. **Postgres 17** in `compose.yaml`, the same major as the Neon database.
3. **Package names** `@linguastream/*` for now. The product name is being reconsidered; renaming means changing the four `name` fields, the `workspace:*` dependency in `apps/api`, the `--filter` names in the root scripts, CI and these docs.
4. **Docs stay on their own branch** (`feature/docs`). Code branches ignore `/docs`; change folders are committed there, not with the code.

## Notes from building
- `apps/api` follows the Nest 12 starter: TypeScript ~6.0 (needed by `@nestjs/schematics`), CommonJS output loading the ESM Nest packages. Tests use Vitest with `unplugin-swc` instead of Jest, so the repo has one test runner.
- pnpm 12 holds back versions published in the last day (`minimumReleaseAge`); `typescript-eslint` is declared as `^8` so a mature version resolves instead of adding exclusions.
- Existing failures, not caused by this change: `components/features/study/StudyCard.test.tsx` and `app/api/study/session/[sessionId]/review/route.test.ts` (19 tests) import `calculateNextReview` from `@/lib/algorithms/fsrs` but mock `@/lib/algorithms/sm2`. They fail on `development` too, so CI on this PR stays red until they are fixed (separate small change).
- pnpm reports `dotenv` and `skills` as "awaiting approval" for install scripts. Neither needs to run one; left unapproved.

## Study first (study/plan.md, Order; D-090)
Block B sections 3 (pnpm + Turborepo, ~4 h) and 5 (Docker for local development, ~2 h). The block's own exercise for section 3 is this card, so it can be done as the exercise.
