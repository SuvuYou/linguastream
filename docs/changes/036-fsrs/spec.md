# 036 – FSRS scheduling, review queue and grading
Status: done
Roadmap step: B6 (Trello Core card [23]; D-004, D-041, D-047, D-063; D-117)

## Goal
- **Scheduler** (`apps/api/src/review/scheduler.ts`): ts-fsrs 6 (FSRS-6 default weights), desired retention 0.9, maximum interval 3,650 days, fuzz on (off in tests). Maps the `cards` columns to ts-fsrs cards and back; previews the next due date for each rating.
- **Queue:** `GET /api/review/queue?limit=20` (1–50) → the user's due cards (`due ≤ now`, oldest first; new cards are due when saved) and `due_count`. Each card carries the word (status, own translation, note), a random connection for the front (newest 50 considered; `null` without connections), the connection count, the short gloss in the native language (or English, or the AI entry), every dictionary entry, and the next due date for Again / Hard / Good / Easy.
- **Grade:** `POST /api/review/cards/:cardId/grade` `{rating 1–4, duration_ms?}` → reschedules with FSRS, writes a review log with the state before, answers the new state, due date, scheduled days and the remaining due count. Another user's card is 404. Word status is never touched (D-041).
- **Mocks:** `review` handler group with invented cards (two with a clip, one AI word without connections).
- No backfill: the baseline migration kept no SM-2 data (D-092). The legacy Study page and `lib/algorithms` stay until card [24] replaces them.

## Acceptance criteria
- [x] Scheduler, service (fake repository, fixed clock and random), routes (auth, Origin, 400, 404) and contract tests; repository on Postgres.
- [x] On your machine: add the dependency, save a few words, call the queue and grade a card; check `cards` and `review_logs`.
