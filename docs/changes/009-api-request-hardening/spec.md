# 009 – Harden API requests: Zod validation, CSRF, rate and size limits
Status: done
Roadmap step: B0 (Trello Core card [0b])

## Problem
The API now authenticates every request (change 008) but accepts any input: no validation, Express's default body limit, no CSRF check and no rate limits. `security.md` items 7 and 9 (D-082) require all four before Core routes land. Route contracts (`packages/contracts`) describe only responses, so request shapes can't be shared with the web client or the extension yet.

## Goal
Every API route gets the same protections by default, and adding a route can't skip them by accident:
1. **Validation:** request body, query and path params are parsed with Zod schemas from the route's contract. Invalid input → `400 { "error": "..." }` naming the fields, never echoing the values.
2. **Size limits:** JSON bodies capped at 100 KB by default (413); routes that need more (captures, ≤ 5 MB) raise it explicitly. String fields in contracts carry a `.max()`.
3. **CSRF:** state-changing requests (POST, PUT, PATCH, DELETE) without an `Authorization` header must send an `Origin` equal to `WEB_ORIGIN`, otherwise `403`. Bearer requests (the extension) skip it: a browser never adds that header on its own.
4. **Rate limits:** per user (per IP on public routes), in memory. A generous default on every route and a strict `@RateLimit()` for routes that call paid or free-tier APIs. Over the limit → `429` with `Retry-After`.

All error bodies match `ApiError`.

## Design
- `packages/contracts`: `RouteContract` gains optional `body`, `query` and `params` schemas. `defineRoute` and existing contracts stay compatible.
- `apps/api/src/http/`:
  - `ZodValidationPipe` + `@ValidBody(route)`, `@ValidQuery(route)`, `@ValidParams(route)`, taking the contract, so the schema can't drift from the web client.
  - `OriginGuard` (global, after `AuthGuard`) for the CSRF rule.
  - Body limit: Nest's JSON parser with a 100 KB limit set in `main.ts`, plus a per-route way to raise it.
  - Rate limits: `@nestjs/throttler` with a tracker that keys by `users.id` (from 008) or IP, and an exception filter that returns `ApiError` bodies.
- Env: `WEB_ORIGIN` in `apps/api/.env` (e.g. `http://localhost:3000`).
- Convention in `codebase-guide/conventions.md`: every route takes input only through `@Valid*()`, and every string in a request schema has a max length.

## Out of scope
- Moving routes from Next.js; applying `@RateLimit()` to `/definition` happens when it moves → card [0c].
- Daily AI quotas and the monthly spend cap (D-022) → card [7].
- The 5 MB capture limit on `POST /api/captures` → card [4] (this change only makes per-route limits possible).
- Content Security Policy → D1.
- Redis-backed limits → when Redis arrives with BullMQ (B2).

## Acceptance criteria
- [ ] Contracts: a route with `body`/`query`/`params` schemas type-checks; existing contracts unchanged; tests.
- [ ] Validation: valid input reaches the handler typed and parsed (coerced query numbers, defaults applied); invalid input → 400 with field paths and no input values; unknown keys stripped.
- [ ] Size: a 101 KB JSON body → 413 `ApiError`; a route with a raised limit accepts it.
- [ ] CSRF: cookie POST with matching Origin → passes; wrong or missing Origin → 403; GET without Origin → passes; bearer POST without Origin → passes.
- [ ] Rate limits: the default and `@RateLimit()` return 429 with `Retry-After` after the limit; two users don't share a counter; public routes count per IP.
- [ ] 400, 403, 413 and 429 bodies parse as `ApiError`; nothing logs request bodies.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass.
- [ ] Docs: `features/target/platform.md` (rate limits row), `feature-queue/2-core.md` item 2, `architecture-target/security.md`, `codebase-guide/conventions.md`, `architecture-legacy/overview.md`.

## Decisions
1. Session cookie stays `SameSite=Lax`; the Origin check is the CSRF protection (D-098, supersedes that part of D-082).
2. Default 300 requests per minute per user on every route; `@RateLimit()` defaults to 20 per minute.
3. In-memory counters until Redis arrives in B2.
4. `@nestjs/throttler`.
