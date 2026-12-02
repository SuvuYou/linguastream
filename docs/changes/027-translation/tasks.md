# 027 – Tasks

- [x] 1. `processing/translate/translate.ts`: chunks of 40 pending lines with 3 lines of context on each side, 3 chunks at once, retry with a note on a wrong count, then split in half; a provider error is retried once; spend cap → `spend_cap`; any other failure → `internal`. Saves each chunk as it finishes.
- [x] 2. `processing/translate/gemini-translator.ts`: instruction and numbered message, JSON answer parsing (code fences, a wrapping object, copied numbers), cost from `GeminiClient.generateText`'s new `onCost` option.
- [x] 3. `translate` step: target = owner's native language (skipped if it matches the track's language), `track_translations` upsert, `line_translations` upsert (`INSERT … FROM unnest … ON CONFLICT`), status / error / progress (translated lines) on the translation, one log line with the cost.
- [x] 4. Tests: core with a fake translator, Gemini prompt and parsing, the step, repository on Postgres.
- [x] 5. Docs and D-106.
- [ ] 6. On your machine: the checks (`pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration`), then send a video and look at the watch page and the worker log line ("Track … → uk: ready, …, $0.00xx"). Please send me the log line from a long video: it's the first real measurement of the context cost (F-15).

## Notes
- No database change: `track_translations` and `line_translations` exist since the baseline (D-095), so account deletion already covers them (they cascade from tracks).
- Videos processed before this change have no translation. Re-sending one makes a new track only if the captions changed; a "Translate" action for existing videos comes with the follow-up card.
- A translation that ends `failed` keeps its finished lines but the watch page shows none until it's `ready`.
- The `@google/generative-ai` SDK has no thinking switch; thinking tokens are counted in the cost (D-101).
