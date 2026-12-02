# Known problems

- No rate limits on routes that call paid or free-tier APIs.
- Word lookup is slow: the panel's translation waits on a Gemini call, and definitions aren't saved.
- Test files aren't type-checked anywhere: `pnpm typecheck`, CI and `next build` use `tsconfig.ci.json`, which excludes `*.test.ts(x)`, and Vitest doesn't check types. On 2026-11-24 they had 148 type errors (see them with `pnpm --filter @linguastream/web exec tsc --noEmit -p tsconfig.json`), mostly test data that no longer matches current types. Not fixed on purpose: most of these tests will be rewritten with the new screens. Tests written from now on should type-check.
- `StudyCard.test.tsx` fails: it imports `calculateNextReview` from `lib/algorithms/fsrs` but mocks `lib/algorithms/sm2`. (The study review route and its failing test were deleted in change 006.)
