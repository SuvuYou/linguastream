# 010 – Tasks

- [x] 1. `/api` global prefix (`configureApp`), tests on `/api/...`.
- [x] 2. `UsersModule`: `GET /api/user`; `UsersRepository` moves to `src/users/`.
- [x] 3. Contract `getWordDefinitionRoute`; `DefinitionModule` with `GeminiClient`, `@RateLimit()`, 502 on Gemini failure or bad output.
- [x] 4. Web: rewrites to `API_URL`, `useWordDefinition` through `apiRequest`, MSW `definition` group, Gemini SDK removed from `apps/web`.
- [x] 5. Next.js `user` and `definition` routes and `lib/gemini` deleted.
- [x] 6. Docs: README, codebase guide, architecture legacy.
- [x] 7. Real sign-in works through the API (2026-11-26). Still to check by hand: the definition panel against real Gemini, once a video can be opened again.
