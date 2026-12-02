# 008 – Tasks

- [x] 1. Dependencies and env: `firebase-admin`, `@linguastream/db`, cookie parsing in `apps/api`; env loading in `main.ts`; `apps/api/.env.example`. → verify: `pnpm --filter @linguastream/api typecheck`, health test still passes.
- [x] 2. `RevocationCache` with its tests. → verify: tests green.
- [x] 3. `FIREBASE_AUTH` provider, `UsersRepository`, `@Public()`, `@CurrentUser()`, `AuthUser` type.
- [x] 4. `AuthGuard` as `APP_GUARD` in `AuthModule`; `@Public()` on health; guard unit tests incl. the logging check. → verify: tests green.
- [x] 5. Integration test through `AppModule` with Supertest. → verify: green.
- [x] 6. Docs: platform feature status, Core feature queue, architecture target + legacy, codebase guide; spec status → done.
- [x] 7. `pnpm lint && pnpm typecheck && pnpm test`; coverage thresholds hold.
