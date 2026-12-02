# 008 – NestJS auth guard for the web session and the extension token
Status: done
Roadmap step: B0 (Trello Core card [0a])

## Problem
`apps/api` is an empty skeleton (`HealthController` only). Every Core route (captures, lookup, vocabulary, review) has to sit behind authentication, and nothing in the API can tell who is calling yet.

Today auth lives only in Next.js: `apps/web/lib/firebase/session.ts` calls `verifySessionCookie(token, true)` on every request, which is a network call to Firebase each time. The extension (B1) will not have a cookie; it will send its own Firebase ID token (D-053, D-079).

## Goal
One NestJS guard that every API route passes through by default:
- Accepts **either** the web `session` cookie **or** `Authorization: Bearer <Firebase ID token>` from the extension (D-053).
- Verifies the signature **locally** on every request; checks revocation (and disabled accounts) through Firebase, **cached per user for ~60 s in memory** (D-080). A logout or account deletion locks out the extension within about a minute.
- Resolves the Firebase uid to our `User` row and puts `{ id, firebaseUid }` on the request, so every later query can be scoped by `user_id`.
- Returns `401 { "error": "Unauthorized" }` (the `ApiError` contract) for anything else, with no token in logs.

## Design
- `AuthModule` in `apps/api/src/auth/`:
  - `FirebaseAdminProvider` – initialises `firebase-admin` once from `FIREBASE_ADMIN_*` env vars (same names the web app uses).
  - `AuthGuard` registered as `APP_GUARD` (on by default). `@Public()` decorator opts a route out; `HealthController` uses it.
  - `RevocationCache` – `Map<uid, { validAfter, disabled, checkedAt }>`, TTL 60 s. A miss calls `getUser(uid)`. Revoked = token `auth_time` < `tokensValidAfterTime`. Exposes `forget(uid)` for our own logout and account deletion later.
  - `@CurrentUser()` param decorator.
- Credential order: if an `Authorization` header is present it is used and the cookie is ignored; an invalid bearer token is a 401, never a fallback to the cookie.
- Cookie: `verifySessionCookie(token, false)`; bearer: `verifyIdToken(token, false)`. `checkRevoked` is `false` on purpose, the cache does that part.
- User lookup with `@linguastream/db` (new dependency of `apps/api`). Unknown uid → 401. Users are still created only by the web sign-in route (`/api/auth/session`), unchanged.
- `apps/api` reads the repo-root `.env` plus the Firebase Admin variables; `.env.example` gains the three names (no values).

## Out of scope
- CSRF (`SameSite=Strict` + Origin check), Zod validation pipe, rate and size limits → card [0b].
- Moving routes from Next.js and pointing the web client at the API (Caddy/dev proxy) → card [0c].
- The one-time sign-in code and custom tokens for the extension → card [1].
- Changing how Next.js creates or clears the session cookie.
- Redis or a shared cache: one API process until D1, so in-memory is enough (D-080).

## Acceptance criteria
- [ ] Unit tests (mocked `firebase-admin` and db): valid cookie, valid bearer token, missing credentials, expired token, forged token (verify throws), revoked session (`auth_time` before `tokensValidAfterTime`), disabled user, unknown uid, bearer wins over cookie, invalid bearer does not fall back to a valid cookie.
- [ ] Cache tests with fake timers: two requests within 60 s → one `getUser` call; after 60 s → a second call; `forget(uid)` → next request calls again.
- [ ] Integration test (Supertest on the Nest app): a protected test route returns the user for a valid credential and 401 otherwise; `/health` stays public.
- [ ] 401 bodies match `ApiError` from `@linguastream/contracts`.
- [ ] No token, cookie or email appears in log output (test asserts on the logger).
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass; coverage thresholds hold.
- [ ] Docs updated: `features/target/platform.md` (item 1 → 🟡/✅), `roadmap/feature-queue/2-core.md`, `architecture-target/` (auth section) and `architecture-legacy/` (API now has auth).

## Decisions needed
- **Unknown uid with a valid token** → 401. Firebase accounts and `User` rows are separate: anyone can create a Firebase account with the public web config, and a row can be missing after account deletion or a local DB reset. The API never creates users; only the web sign-in route does.

## Notes
- Block C study runs alongside this change.
- Found while writing this spec, not fixed here: `POST /api/auth/session` upserts a `User` for any valid Firebase token, so anyone who creates a Firebase account in our project gets a row. That conflicts with "no public sign-up" (D-038). Needs an allowlist or Firebase sign-up turned off before friends get access (D1).
