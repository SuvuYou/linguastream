# 011 – One-time sign-in codes for the extension
Status: done
Roadmap step: B1 (Trello Core card [1])

## Problem
The extension has no cookie; it signs in to Firebase with a custom token minted for the signed-in web user (D-053). If the page fetched that token, an XSS on our site could steal it (`security.md` item 4). Spike 003 proved the safer variant (F-20, D-079): the page gets a short-lived one-time code, hands it to the extension, and the extension's service worker exchanges it for the custom token. Nothing in the API does this yet.

## Goal
Two API routes:
1. `POST /api/extension/code` – signed-in web user (session cookie, Origin = web app) gets `{ code, expires_at }`. Single use, valid for 2 minutes.
2. `POST /api/extension/token` – public; body `{ code }`; only from the extension's origin (`chrome-extension://<EXTENSION_ID>`). Returns `{ custom_token }` for the user the code was issued to. The code is spent on the first attempt, valid or not.

Plus: logging out on the web revokes the user's Firebase refresh tokens, so the extension is refused within about a minute (D-080).

## Design
- Contracts (`packages/contracts/src/extension.ts`): `createExtensionCodeRoute`, `exchangeExtensionCodeRoute`. The extension repo will import the second one.
- `apps/api/src/extension/`:
  - `SignInCodes`: 32 random bytes, base64url. Stored in memory as SHA-256 hash → `{ userId, firebaseUid, expiresAt }`; expired entries swept on each call. Only one live code per user: a new one replaces the old.
  - Controller: `/code` behind the normal guard, `@RateLimit(5)`; `/token` `@Public()`, `@RateLimit(10)` per IP, and `@AllowedOrigin("extension")` so `OriginGuard` expects the extension's origin instead of the web app's (that's the "bound to the extension ID" part).
  - Exchange: look up and delete the code; missing, expired or already used → `401 { error: "Unauthorized" }`; otherwise `createCustomToken(firebaseUid)` through the existing `FIREBASE_AUTH` provider.
  - Never logged: the code, its hash, the custom token.
- Env: `EXTENSION_ID` in `apps/api/.env` (the spike's fixed ID, `kboemeffohobecdiilicpinijpchenbf`).
- Web logout (`DELETE /api/auth/session`, Next.js): verify the cookie and call `revokeRefreshTokens(uid)` before clearing it. A missing or invalid cookie still just clears it.

## Out of scope
- The page that requests a code and messages the extension, and the extension itself → card [2].
- Account deletion's revocation (account deletion is built in D1).
- Multiple API processes (codes would need Redis; same as the revocation cache, D-080).

## Acceptance criteria
- [ ] `/code`: 201 with a code and `expires_at` ~2 min ahead for a signed-in cookie request from the web origin; 401 without a session; 403 from another origin; a second code makes the first one invalid.
- [ ] `/token`: valid code from the extension origin → custom token for that user's uid; same code twice → second is 401; expired code (fake timers) → 401; unknown code → 401; wrong or missing Origin → 403; over-long body → 400; 11th call in a minute → 429.
- [ ] No code, hash or token in log output (test asserts on the logger).
- [ ] Logout: valid cookie → `revokeRefreshTokens(uid)` then cookie cleared; invalid cookie → cleared without calling Firebase.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass.
- [ ] Docs: `features/target/capture.md` (extension sign-in → 🟡), `feature-queue/2-core.md` item 3, `architecture-target/auth.md` (diagram with the code exchange), `architecture-legacy/overview.md`, `codebase-guide/commands.md` (`EXTENSION_ID`).

## Decisions
1. Codes in memory.
2. 2 minutes, one live code per user.
3. Web logout revokes the user's Firebase sessions in this change. Revocation is per user: it also signs out their other browsers.
