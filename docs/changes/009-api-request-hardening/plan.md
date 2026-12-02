# 009 – Plan

## Approach
- `packages/contracts/src/route.ts`: `RouteContract` gains optional `body`, `query`, `params` schemas; `defineRoute` infers them; `RequestBody/RequestQuery/RequestParams<R>` give handlers the parsed types. Defaults keep `RouteContract<TResponse>` (web `apiRequest`, `mockRoute`) accepting any contract.
- `apps/api/src/http/`:
  - `zod-validation.pipe.ts` + `valid-input.decorators.ts`: `@ValidBody/@ValidQuery/@ValidParams(route)`. A contract without the schema throws at startup. 400 body lists `part.field: reason`, no values.
  - `origin.guard.ts`: global; POST/PUT/PATCH/DELETE without `Authorization` need `Origin === WEB_ORIGIN` (D-098), else 403.
  - `rate-limit.ts`: `RateLimitGuard` (extends `ThrottlerGuard`) keyed `user:<id>` or `ip:<ip>`, 429 with `ApiError` body and `Retry-After`; `@RateLimit(limit = 20, ttlMs = 60_000)`.
  - `http.module.ts`: `ThrottlerModule` (300/min default), guards registered after `AuthModule`'s, so the limiter sees the user.
  - `body-limits.ts`: app created with `bodyParser: false`; `applyBodyLimits` adds per-path larger parsers, the 100 KB default, and an error handler turning parser errors into `ApiError` 413/400.
- `createTestApp()` sets the app up like `main.ts` and fakes `WEB_ORIGIN`.

New dependencies in `apps/api`: `@nestjs/throttler`, `express` (already installed through Nest), `zod`.

## Risks
- Counters live in memory: reset on restart, one process only (decision 3).
- Rate limit keys include the route, so the 300/min default is per user per route.
- Behind Caddy (D1) `req.ip` is Caddy's address until Express `trust proxy` is set; noted in `security.md`.
