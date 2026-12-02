# 037 – Tasks

- [x] 1. Backend: `undoReviewRoute`, `ReviewRepository.lastLog` / `undo`, `ReviewService.undo`; `ReviewConnection.highlight`.
- [x] 2. Web: `hooks/useReview.ts`, `lib/review/intervals.ts`, `components/features/review/` (`ReviewScreen`, `ReviewCardView`, `ClipPlayer`); `/dashboard/study` page; nav label "Review".
- [x] 3. Mocks: highlight and undo.
- [x] 4. Tests; docs, D-118.
- [x] 5. On your machine: `pnpm lint && pnpm typecheck && pnpm test`, `pnpm test:integration`, then a review session.

## Legacy files to delete (no longer used by any route)
- `apps/web/components/pages/StudyPage.tsx`, `StudyPage.test.tsx`
- `apps/web/components/features/study/` (`StudyCard`, `SessionCompleteState`, `SessionEmptyState` and their tests)
- `apps/web/hooks/useStudyQueue.ts`, `useStudyQueue.test.ts`, `useStudySessionRating.ts`, `useStudySessionRating.test.ts`
- `apps/web/types/study.ts`
- `apps/web/lib/algorithms/fsrs.ts`, `sm2.ts`
Check with `pnpm typecheck` after deleting; the Decks pages may still import some of these.
