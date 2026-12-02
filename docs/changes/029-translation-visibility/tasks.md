# 029 – Tasks

- [x] 1. Contracts: `TranslationErrorCode`, `StepProgress`, `progress` on step events, `translation_failed` event, `error_code` and `progress` on `VideoTranslation`.
- [x] 2. `GeminiCallError` (model, status or `timeout`, retryable, `GEMINI_<status>` code); the translator turns it into `TranslationProviderError`.
- [x] 3. `translateLines`: error classification, 5 s wait before retrying a busy provider, `onProgress`, `onChunkFailure`.
- [x] 4. Step reporter (`StepContext.report`): progress and translation-failed events from the translate step, in the pipeline and in translate jobs; progress saved per chunk; `openTranslations` in the SSE opening state.
- [x] 5. Web: `lib/processing/eta.ts`, toast progress and failure, card overlay and note, watch-page progress and reason.
- [x] 6. Docs, D-110.
- [ ] 7. On your machine: the checks and the by-hand tests.

## Notes
- The time estimate starts from the first progress event the page sees, so it appears after the second chunk (and at least 5 s).
- `track_translations.progress` counts lines (it was unused before).
