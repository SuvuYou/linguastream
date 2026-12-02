# 022 – Tasks

- [x] 1. Contract `getUsageRoute` / `UsageSummary` with tests.
- [x] 2. `UsageStore` (Redis: atomic add-within-limit in Lua, counters with expiry), `SpendLimiter` (month spend, cap, log once), `UsageService` (transfer reserve/refund, AI call, summary).
- [x] 3. Captures: count caption characters after the duplicate check, reserve, give back if storing fails; 429 with minutes left.
- [x] 4. Definitions: cap check (503) and AI quota (429) before Gemini; `GeminiClient` records each call's cost from its token usage.
- [x] 5. Worker: `SpendLimiter` in every step's context, for the paid steps of [8] and [10].
- [x] 6. `GET /api/usage` (admins also see the month's spend).
- [x] 7. Tests: unit, API, Redis (including 50 concurrent additions never passing the limit). D-101; docs.
- [x] 8. `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration`; by hand: `GET /api/usage`, then a capture with `TRANSFER_CHARS_PER_DAY=1000` in `apps/api/.env` → 429.

## Notes
- A single video longer than ~3 hours can't be transferred at all under the daily limit. Raise `TRANSFER_CHARS_PER_DAY` if that matters.
- "Marked to translate later" when the cap is reached is the translation step's job (card [10]); this change gives it `spend.canSpend()`.
- The price of `gemini-3.5-flash` ($0.50 / $3.00 per 1M tokens) is an assumption; check Google's pricing page. Flash-lite is from `cost.md`.
- The extension shows whatever error text the API sends; check that a 429 from `POST /api/captures` reads well in the button.
- Also fixed: the Redis processing test sometimes missed the first events (it waited a fixed 300 ms for `QueueEvents`); it now waits until the listener is ready.
