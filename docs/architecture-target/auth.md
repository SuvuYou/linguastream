# Auth

**Since D-053:** one domain split by path (`/api/*` → NestJS, the rest → Next.js); both verify the Firebase session cookie through one shared check. The extension gets a short-lived custom token from our page, signs in to Firebase and sends ID tokens to NestJS.

- Web app: Firebase (Google sign-in or email + password) → existing httpOnly session cookie.
- Public pages don't load Firebase; the sign-in modal imports it dynamically (D-013).
- Extension (confirmed by spike 003, D-079):

```mermaid
sequenceDiagram
  participant P as Our page (signed in)
  participant A as API (NestJS)
  participant E as Extension service worker
  participant F as Firebase Auth
  E->>P: popup "Sign in" opens /extension/connect<br/>(sign-in first if needed, then back via ?next=)
  P->>A: POST /api/extension/code (session cookie, Origin = web app)
  A-->>P: { code, expires_at }: single use, 2 minutes
  P->>E: chrome.runtime.sendMessage(EXTENSION_ID, code)<br/>only our origin (externally_connectable + origin check)
  E->>A: POST /api/extension/token { code }<br/>Origin = chrome-extension://EXTENSION_ID
  A->>F: createCustomToken(uid)
  A-->>E: { custom_token }
  E->>F: signInWithCustomToken (firebase/auth/web-extension, bundled)
  E->>A: API calls with its own ID token (Bearer)
  A->>A: verifyIdToken(token) locally<br/>revocation via getUser(uid), cached 60 s (D-080)
  Note over P,A: Web logout (DELETE /api/auth/session) or account deletion → revokeRefreshTokens(uid)
  A-->>E: 401 revoked → the extension signs itself out
```

  The page never holds a token (F-20, change 011). Codes are 32 random bytes, kept in memory as SHA-256 hashes, one live code per user, spent on first use; `/token` accepts only the extension's origin (`@AllowedOrigin("extension")`, even with an `Authorization` header) and 10 tries a minute per IP. `revokeRefreshTokens` is per user, so a web logout also signs out the user's other browsers and the extension.

  The extension ID is a constant set by the manifest `key`. The session survives service-worker restarts and browser restarts; the ID token refreshes itself.

## API guard (change 008)
`apps/api/src/auth/`. `AuthGuard` is registered globally (`APP_GUARD`), so every route requires auth unless marked `@Public()` (only `GET /health`).

1. `Authorization: Bearer <ID token>` if the header is present (the extension), otherwise the `session` cookie (the web app). An invalid bearer token is a 401; the guard never falls back to the cookie.
2. `verifyIdToken` / `verifySessionCookie` with `checkRevoked: false`: the signature check is local (Google's public keys, cached by the Admin SDK).
3. `RevocationCache`: `getUser(uid)` at most once per user per 60 s, in memory. Revoked if the token's `auth_time` is before `tokensValidAfterTime`; disabled accounts and users Firebase no longer knows are rejected. `forget(uid)` drops the entry; our logout and account deletion must call it. The cache is per process, fine until there is more than one API process.
4. `UsersRepository` maps the Firebase uid to `users.id`. No row → 401: the API never creates users, only the web sign-in route does.
5. The request gets `{ id, firebaseUid }`, read with `@CurrentUser()`. Scope every query by that `id`.

Every rejection is `401 { "error": "Unauthorized" }` (the `ApiError` contract). The log line holds only the reason (`missing`, `invalid`, `revoked`, `disabled`, `unknown-user`). A Firebase outage during the revocation lookup is a 500, not a 401.

Open: `/api/auth/session` in Next.js creates a user for any valid Firebase token, which conflicts with "no public sign-up" (D-038); see `changes/008-api-auth-guard/spec.md`, to fix before D1.

Since D-038 the private instance has no public sign-up (accounts are created by hand) and the demo preferably has no login. The landing page and sign-in modal (D-013) therefore apply to the deferred public edition, or to the demo if it ever needs a login.
