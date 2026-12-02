# 044 – Plan

## Approach
- **API preview:** `apps/api/src/placement/preview.ts` holds the design's sentence per language as `{ text, lemma }` words (lemma null for names; punctuation stays on the word). `PlacementRepository.preview(language)` looks the lemmas up in `lemma_frequencies` and returns `{ text, rank }`. The service caches it with the bands. A language without a sentence gets `[]`.
- **Routing:** `lib/onboarding/require-onboarded.ts` (server only) reads the user with `getCurrentUser()` and calls `redirect("/onboarding")` when the user exists and `onboardedAt` is null. Called from `app/dashboard/layout.tsx` (library, decks, review) and `app/watch/[videoId]/page.tsx`. No user (mock mode, signed out) → no redirect; the proxy already handles sign-in.
- **Pages:** `app/onboarding/page.tsx` (step 1) and `app/onboarding/level/page.tsx` (step 2) render client screens from `components/features/onboarding/`: `OnboardingSteps` (the step indicator), `LanguagesStep`, `LevelStep`, `BandPicker` (radio group: roving tab index, arrows, Home/End), `PlacementPreview`. Both read an optional `next` (through `safeNextPath`), used by the Account page.
- **Data hooks:** `useUpdateUser` in `hooks/useUser.ts` (sets the `["user"]` query); `hooks/usePlacement.ts` with `usePlacement` and `useSetPlacement` (invalidates `["user"]`, `["placement"]`, `["word-pack"]`, `["word-lookup"]` so the watch page shows the new statuses). Errors show inline under the Continue button and keep the step.
- **Pure helpers** in `lib/onboarding/placement.ts`: which rows read as known for a choice, whether a preview word is unknown, number formatting ("1 000" with a narrow no-break space, set in mono).
- **Account:** `components/features/account/AccountScreen.tsx` with a settings group of two rows; `AccountMenu` gets an "Account" item.
- Styling from DESIGN.md tokens: known rows as a mint tint (they are known words), the chosen row in accent, unknown preview words as the coral word chip, numbers in mono.

## API changes
- `PlacementBands.preview: { text: string; rank: number | null }[]`.

## Files touched
- `packages/contracts/src/placement.ts` (+ test); `apps/api/src/placement/` (preview, repository, service, tests); `apps/web/mocks/fixtures/placement.ts`.
- New: `apps/web/app/onboarding/`, `apps/web/components/features/onboarding/`, `apps/web/components/features/account/`, `apps/web/lib/onboarding/`, `apps/web/hooks/usePlacement.ts`.
- Changed: `apps/web/app/dashboard/layout.tsx`, `apps/web/app/watch/[videoId]/page.tsx`, `apps/web/app/account/page.tsx`, `apps/web/hooks/useUser.ts`, `apps/web/components/layout/AccountMenu.tsx`.

## Risks
- The server check reads the database on every dashboard render (one primary-key read, as `getCurrentUser` already does elsewhere).
- Old users see onboarding once (D-124); intended.

## Tests
- Contract, repository (Postgres) for preview ranks, service cache.
- Web: redirect helper (user null / onboarded / not); LanguagesStep, LevelStep, BandPicker keyboard, PlacementPreview colouring, AccountScreen links, AccountMenu item; hooks invalidate the right queries.
