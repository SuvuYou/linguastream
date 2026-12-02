# 022 – Transfer quota, AI quota and monthly spend cap
Status: done
Roadmap step: B2 (Trello Core card [7], D-010, D-022)

## Problem
Nothing limits how much a user can transfer or how often the API calls Gemini. `/api/definition` already makes a paid call per request (only rate-limited to 20/min), and cards [8] and [10] add paid steps to processing. D-022 requires our own cap, not provider budget alerts.

## Goal
- **Transfer quota:** 165,000 characters of transcript text (~3 hours of video) per user per day, reset at midnight Europe/Berlin. Counted on the server from the stored track's text (not from anything the browser claims, D-022). A capture over the quota answers 429 with how much is left, shown as approximate minutes; a duplicate capture (same track again) doesn't count.
- **AI quota:** 200 AI calls per user per day (definitions now, sense-in-context later), on top of the per-minute rate limit. Over it: 429 "Daily AI limit reached".
- **Monthly spend cap:** $10 per calendar month (UTC) for the whole instance. Every paid call records its real cost from the provider's reported token usage × price constants, in micro-dollars, in Redis. Before a paid call, the cap is checked.
- **When the cap is reached:**
  - Processing finishes without paid steps: the track becomes `ready`, translation is skipped and marked to translate later (the translation step reads the flag when card [10] lands).
  - Definitions answer 503 "AI limit reached for this month".
- **Visible to the user:** `GET /api/usage` → today's transfer use and limit, today's AI calls and limit, whether paid features are paused this month. (UI comes later; the extension shows the 429 message it gets.)
- **Visible to the admin:** the worker and API log once when the cap is reached; `GET /api/usage` adds the month's spend for admins.
- Counters live in Redis with expiry (day keys ~2 days, month keys ~40 days) and contain IDs and numbers only.

## Out of scope
A usage screen, per-user monthly limits, upload minutes (D-066), changing limits without a deploy (limits are config constants with env overrides).

## Acceptance criteria
- [x] Capture over the quota → 429 with remaining minutes; duplicates free; counted from server-side text.
- [x] Definition: 429 over the daily AI quota, 503 when the cap is reached; cost recorded from token usage.
- [x] Spend tracked per month; a processing step can ask "may I spend?" and skip when not.
- [x] `GET /api/usage` (user and admin view), contract with tests.
- [x] Tests (unit, Redis); `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass.
- [x] Docs: `features/target/processing.md`, `architecture-target/cost.md`, privacy note if needed; resolve Q-28.

## Decisions
1. Transfers: 165,000 characters per user per day (Berlin midnight).
2. Spend cap: $10 a month.
3. Cap reached: finish without paid steps; definitions say the AI limit is reached.
4. AI: 200 calls per user per day.
