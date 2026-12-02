# 008 – Plan

## Approach
A Nest `AuthModule` with a global guard. Firebase Admin and the user lookup sit behind small providers, so tests swap them with `overrideProvider` instead of mocking modules.

Request flow:
1. Route marked `@Public()` → pass.
2. `Authorization: Bearer <t>` present → `verifyIdToken(t, false)`. Otherwise `session` cookie → `verifySessionCookie(c, false)`. Neither → 401. Verify throws (expired, forged, wrong project) → 401.
3. `RevocationCache.check(uid, auth_time)`: cache entry younger than 60 s → use it; else `getUser(uid)` and store `{ validAfterSec, disabled, checkedAt }`. Revoked if `auth_time < validAfterSec`; disabled → 401. `getUser` throwing `auth/user-not-found` → 401.
4. `UsersRepository.findByFirebaseUid(uid)` → none → 401.
5. `request.user = { id, firebaseUid }`; `@CurrentUser()` reads it.

All 401s throw one `UnauthorizedException` whose body is `{ error: "Unauthorized" }` (matches `ApiError`). Reasons go to the logger at `debug` level as a short code (`missing`, `invalid`, `revoked`, `disabled`, `unknown-user`), never the token, cookie or email.

## Affected files
**New (`apps/api/src/auth/`)**
- `auth.module.ts` – providers below, `APP_GUARD` → `AuthGuard`, exports `RevocationCache`.
- `firebase-admin.provider.ts` – `FIREBASE_AUTH` token; `initializeApp` once from `FIREBASE_ADMIN_PROJECT_ID`, `_CLIENT_EMAIL`, `_PRIVATE_KEY`; returns `getAuth()`.
- `auth.guard.ts`, `revocation-cache.ts`, `public.decorator.ts`, `current-user.decorator.ts`, `auth-user.ts` (the `{ id, firebaseUid }` type).
- `users.repository.ts` – the one DB query (`db.user.findUnique` by `firebaseUid`, selecting `id`).
- Tests: `auth.guard.test.ts`, `revocation-cache.test.ts`, `auth.integration.test.ts` (Supertest, with a test-only controller).

**Changed**
- `apps/api/src/app.module.ts` – import `AuthModule`.
- `apps/api/src/health/health.controller.ts` – `@Public()`.
- `apps/api/src/main.ts` – load the repo-root `.env` and `apps/api/.env` with `process.loadEnvFile` (Node ≥ 24, if present), before Nest starts.
- `apps/api/package.json` – add `firebase-admin` (same major as web, ^13) and `@linguastream/db: workspace:*`; `cookie-parser` + types, or read the `Cookie` header with the `cookie` package (pick the smaller; only one cookie is read).
- `apps/api/.env.example` (new) – the three `FIREBASE_ADMIN_*` names, no values. Root `.env.example` comment: mention `apps/api/.env`.
- Docs: `features/target/platform.md`, `roadmap/feature-queue/2-core.md` (item 1 → 🟡), `architecture-target/` auth section, `architecture-legacy/` (API has auth), `codebase-guide/` (API env file).

No schema change, no migration, no new contract (the 401 body uses `ApiError`).

## Risks
- **Revocation cache is per process.** Fine until there is more than one API process (D-080); note it in `architecture-target/`.
- **`firebase-admin` in the API test run** must never hit the network: tests always override `FIREBASE_AUTH`; the provider throws if env vars are missing, so a forgotten override fails loudly instead of calling Google.
- **`@linguastream/db` import in tests** creates a Prisma client at import time (no connection until a query). Tests override `UsersRepository`, so no DB is needed for `pnpm test`.
- Session cookie stays `SameSite=Lax` from Next.js until card [0b].

## Test plan
- `revocation-cache.test.ts` (fake timers): miss → one `getUser`; hit within 60 s → no call; after 60 s → call again; `forget(uid)` → call again; revoked / not revoked by `auth_time`; disabled; user-not-found.
- `auth.guard.test.ts`: public route; cookie valid; bearer valid; none; verify throws (expired / forged); revoked; disabled; unknown uid; bearer wins over cookie; invalid bearer + valid cookie → 401; logger never receives the token, cookie or email.
- `auth.integration.test.ts`: real `AppModule` with overridden `FIREBASE_AUTH` and `UsersRepository`; `GET /health` 200 without credentials; test route 200 with `{ id }` for a valid cookie and for a valid bearer; 401 body parses as `ApiError`.
- `pnpm lint && pnpm typecheck && pnpm test` at the end.
