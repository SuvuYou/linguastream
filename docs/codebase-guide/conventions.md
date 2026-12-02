# Conventions

- **Language codes:** `LANGUAGES` in `helpers/const.ts` (currently `en`, `de`). `UNKNOWN_SOURCE_LANGUAGE = "unknown"` is a placeholder value, not null.
- **Naming:** DB columns in snake_case; TS in camelCase.
- **Route params** in Next 16 are Promises and must be awaited.
- **Migrations:** always `prisma migrate dev`. Never `db push` (the project moved off it after drift).
- **Tests:** colocated `*.test.ts(x)`. DB access is mocked via `helpers/tests/mocks/`. Integration tests against a real DB don't exist yet.
- **npm audit:** never `--force` (it downgrades Next.js and firebase-admin).
- **Line endings:** the repo has no `.gitattributes`, and Windows checkouts show CRLF-only diffs. Add `.gitattributes` with `* text=auto eol=lf`.

## API (`apps/api`) request rules

- Every route requires auth unless marked `@Public()`; read the user with `@CurrentUser()` and scope every query by `user.id` (change 008).
- Every route has a contract in `packages/contracts` (`defineRoute`), with `body`, `query` and `params` schemas for whatever input it takes. Every string in them has a `.max()`.
- Handlers take input only through `@ValidBody(route)`, `@ValidQuery(route)` and `@ValidParams(route)`, typed with `RequestBody<typeof route>` and its siblings. Never `@Body()`, `@Query()`, `@Param()` or `@Req()` for input.
- Routes that call paid or free-tier APIs get `@RateLimit()`. A route that needs a JSON body over 100 KB goes in `LARGER_BODY_LIMITS` (`src/http/body-limits.ts`).
- State-changing routes need nothing extra for CSRF: `OriginGuard` checks every cookie request (D-098).
- Tests: `createTestApp()` from `src/test/auth-fakes.ts` builds the real app with Firebase, the users table and `WEB_ORIGIN` faked.

## Request flow rules (web app, until routes move to the API)

- Client components fetch through API routes with TanStack Query hooks (`hooks/`).
- Every API route calls `getCurrentUser()` and returns 401 without a session.
- DB access lives in `lib/db-helpers/*`.
- Request params are validated with Zod schemas in `helpers/params-schema.ts`.
- Player ↔ subtitles ↔ word panel communicate through a typed event bus (`events/`).
