# 040 – Tasks

- [x] 1. Migration `20261202010000_user_preferences`: `users.preferences` JSONB, default `{}`.
- [x] 2. API `preferences/` module: `preferencesOf` / `applyChange`, `PreferencesRepository` (read; update in one transaction), `PreferencesController` (GET, PATCH); registered in `app.module.ts`.
- [x] 3. Tests; docs, D-122.
- [x] 4. On your machine: `pnpm db:migrate`, `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`, then the check in the spec.
