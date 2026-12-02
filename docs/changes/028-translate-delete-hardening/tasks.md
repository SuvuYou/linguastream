# 028 – Tasks

- [x] 1. `apps/api/src/ai/`: `gemini.client.ts` (moved from `definition/`), `prompts/{punctuation,translation,definition,language-name}.ts`, `prompts/prompts.test.ts`. Punctuation and its retry note now in English; definition prompt as system instruction + JSON message, answering in the native language.
- [x] 2. `processing/processing.sql.ts`; the repository calls `db.$executeRaw(builder(...))`.
- [x] 3. `startup/wait-for-services.ts` used by `main.ts` and `worker.ts`; `ProcessingError.detail`, `describeError`, `errorReason`; NLP client details; "failed at <step>" in the worker log.
- [x] 4. Session route: Origin check, 5-minute sign-in age, `verifyIdToken(token, true)`, no error text in the log. API: `x-powered-by` off, `trust proxy` loopback.
- [x] 5. Contracts: `TranslationStatus`, `VideoTranslation`, `translateVideoRoute`, `deleteVideoRoute`; `translation` on `VideoDetail` and `LibraryVideo`.
- [x] 6. API: `VideosService` (request translation, delete), repository (`translationState`, `markTranslationPending`, `deleteVideo`), `ProcessingQueue.enqueueTranslation`, worker routes `translate-track` jobs to `TrackProcessor.translate`, start-up sweep of open translations, `failOpenTranslations` after the last attempt.
- [x] 7. Web: `hooks/useVideoActions.ts`, `VideoCardMenu`, `TranslateButton`, `WatchHeader` action slot, library server-unreachable banner; mocks for both routes.
- [x] 8. Docs, D-107–D-109.
- [ ] 9. On your machine: delete the old copies that moved to `apps/api/src/ai/`: `apps/api/src/definition/gemini.client.ts` and `apps/api/src/definition/gemini.client.test.ts`.
- [ ] 10. Firebase console: Authentication → Settings → User actions → untick "Enable create (sign-up)"; check the sign-in providers.
- [ ] 11. The checks and the by-hand tests from the spec.

## Notes
- The punctuation prompt changed language (German → English). Spike 002 measured the German wording; if rejected chunks go up, compare `tracks.normalisation.report` before and after.
- New users get `native_language = "en"` from the session route; change yours on the account page if it isn't Ukrainian yet (translations go into it).
- `trust proxy` must change before D1 (Caddy runs in a container, not on loopback): security rule 9.
