# 011 – Tasks

- [x] 1. Contracts: `createExtensionCodeRoute`, `exchangeExtensionCodeRoute`.
- [x] 2. `SignInCodes` (memory, hashed, 2 min, one per user).
- [x] 3. `ExtensionController`: `/code` (cookie, 5/min), `/token` (public, extension origin only, 10/min per IP).
- [x] 4. `OriginGuard`: `@AllowedOrigin("extension")`, `EXTENSION_ID`.
- [x] 5. Web logout calls `revokeRefreshTokens`.
- [x] 6. Docs.
- [x] 7. `EXTENSION_ID` in `apps/api/.env`, then `pnpm lint && pnpm typecheck && pnpm test`.
