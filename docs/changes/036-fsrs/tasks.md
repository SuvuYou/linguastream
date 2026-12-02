# 036 – Tasks

- [x] 1. Contracts `review.ts`: `ReviewCard`, `ReviewQueue`, `getReviewQueueRoute`, `ReviewGrade`, `ReviewGraded`, `gradeReviewRoute`.
- [x] 2. `apps/api/src/review/`: `ReviewScheduler` (ts-fsrs), `ReviewRepository`, `ReviewService` (clock and random injected), `ReviewController`, `ReviewModule`.
- [x] 3. Web mocks: `fixtures/review.ts`, `handlers/review.ts` (group `review`).
- [x] 4. Tests; docs, D-117.
- [x] 5. On your machine:
  1. `pnpm --filter @linguastream/api add ts-fsrs@^6.0.1` (updates `apps/api/package.json` and the lockfile; I didn't copy those).
  2. `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`.
  3. Signed in: `/api/review/queue` shows the words you saved; grade one from the console:
     `fetch("/api/review/cards/<card_id>/grade", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({rating: 3})}).then(r => r.json())`

## Notes
- No schema change; `cards` already has the FSRS columns and `review_logs` cascade on account deletion.
- Legacy files to delete when [24] ships: `apps/web/lib/algorithms/fsrs.ts`, `sm2.ts`, the legacy Study page and its hooks.
