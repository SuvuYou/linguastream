# 012 – Tasks

- [x] 1. Extension repo: build (esbuild, manifest from `.env`), service worker, popup, contracts link, tests, `CLAUDE.md`, README.
- [x] 2. Web: `next` after sign-in (`proxy.ts`, sign-in page, `safeNextPath`).
- [x] 3. Web: `/extension/connect` with `ConnectExtension`, MSW `extension` group.
- [x] 4. Docs.
- [x] 5. By hand (2026-11-26): Load unpacked shows the fixed ID; Sign in from the popup (signed out and signed in on the web); popup Sign out; web logout reaches the extension; page without the extension says so.
- [x] 6. Connect page: a 401 (revoked session, cookie still there) clears the cookie and signs in again with `next`; API down shows "server isn't reachable" with retry.
