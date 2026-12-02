# 012 – Extension: sign in through the web app handoff
Status: done
Roadmap step: B1 (Trello Core card [2])
Repositories: `linguastream_extension` (new, private, D-039) and this one (the page part).

## Problem
The API can issue and redeem one-time sign-in codes (change 011), but nothing uses them: the extension repository is empty apart from the gitignored spikes, and the web app has no way to hand a code to the extension. Spike 003 proved the whole flow with throwaway JavaScript (D-079, F-20).

## Goal
- A real MV3 extension in `linguastream_extension`: TypeScript, bundled with esbuild, the spike's manifest `key` (ID `kboemeffohobecdiilicpinijpchenbf`), `firebase/auth/web-extension` in the service worker. The spikes folder is context only and stays out of git.
- **Sign in starts in the extension.** Signed out, the popup shows **Sign in**, which opens `<WEB_ORIGIN>/extension/connect` in a new tab. That page signs the user in first if needed (sign-in returns to it), then gets a code (`createExtensionCodeRoute`) and sends it to the extension (`chrome.runtime.sendMessage(EXTENSION_ID, { type: "connect", code })`). The service worker accepts it only from the web app's origin, exchanges it (`exchangeExtensionCodeRoute`), signs in with the custom token and answers `{ ok: true }`. The page shows connected, failed (with retry), or "extension not installed".
- **Signed in, the popup** shows the email (from `GET /api/user` with the extension's own ID token) and **Sign out**. A 401 from the API signs the extension out, which is how a web logout reaches it (change 011, D-080).

## Design
**Extension repository**
- `manifest.json` (MV3): `key` from spike 003, `permissions: ["storage"]`, `host_permissions` and `externally_connectable.matches` both the web app's origin only, background service worker `dist/background.js` (module), popup.
- The extension calls the API through the web app's origin (`<WEB_ORIGIN>/api/*`): Next.js forwards it locally, Caddy in production (D-053). One origin to allow, no separate API host.
- `src/background.ts`: Firebase app + `firebase/auth/web-extension`; `onMessageExternal` for `connect` (origin check again in code, not just the manifest); `onMessage` for the popup (`whoami`, `signOut`). The connect and whoami logic lives in small functions that take their dependencies, so they're tested without Chrome or Firebase.
- `src/popup.ts` + `popup.html`: no Firebase, asks the service worker.
- Build-time config from `.env` through esbuild `define`: Firebase web config (public values), `WEB_ORIGIN`. `pnpm build` writes a loadable `dist/` (manifest generated with the configured origin). `pnpm dev` rebuilds on change.
- Tooling like the main repo: pnpm, TypeScript strict, Vitest, ESLint. `CLAUDE.md` carrying the extension's hard rules (only copy what YouTube's player loaded; no own caption requests; no tokens on the page; no transcript text in logs; private repository).
- `@linguastream/contracts` from the local checkout (`link:../linguastream/packages/contracts`) for now; see decision 1.

**Web app**
- `/extension/connect` page with `ConnectExtension` (existing primitives, no new styling): runs once on load, `apiRequest(createExtensionCodeRoute)` then `chrome.runtime.sendMessage`. `NEXT_PUBLIC_EXTENSION_ID` in `apps/web/.env.local`.
- Sign-in returns where it started: `proxy.ts` redirects to `/auth/signin?next=<path>`; the sign-in page goes to `next` after signing in. Only same-site paths (`/…`, not `//…`) are followed.
- MSW: an `extension` handler group for the code route.

## Out of scope
- Capture, the transfer button, minimum-version check → cards [3]–[5].
- Telling the extension to sign out immediately on web logout (it signs out on its next API call).
- Packaging for friends and the published contracts package → before D1.

## Acceptance criteria
- [ ] `pnpm build` in the extension repo produces `dist/`; Load unpacked shows ID `kboemeffohobecdiilicpinijpchenbf`.
- [ ] Popup Sign in → connect page → (sign-in if needed, then back) → page shows connected; popup shows the same email.
- [ ] `next` only follows same-site paths (tests for `//evil.example` and absolute URLs).
- [ ] Popup Sign out → popup shows signed out; web session unaffected.
- [ ] Web logout → next time the popup opens it shows signed out.
- [ ] Without the extension installed the page says so instead of failing silently.
- [ ] Extension unit tests: connect accepts only the web origin, sends the code, signs in with the returned token, reports errors; whoami signs out on 401; nothing logs the code or token.
- [ ] Web tests: `ConnectExtension` success, extension missing, extension error, code request failure.
- [ ] Both repos: lint, typecheck, test pass.
- [ ] Docs: capture feature (sign-in ✅ once checked by hand), Core queue item 3, `architecture-target/auth.md`, codebase guide (the second repository and how to run it).

## Decisions
1. Contracts linked from the local checkout (`link:../linguastream/packages/contracts`); published before friends get the extension.
2. The extension calls the API through the web app's origin.
3. Sign-in starts from the extension popup; the web app does the sign-in and the handoff.
4. The GitHub repository is private. Product and repository names will change with the rebrand (Q-20); until then "LinguaStream" stays.
