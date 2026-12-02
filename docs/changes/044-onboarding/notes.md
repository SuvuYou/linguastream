# 044 – Notes

## Implementation – 2026-12-02
- Checks in the Linux copy: contracts 15 files / 61 tests, API 52 / 329, API Postgres (placement, users) 9, web 83 / 519 with coverage ≈89 % lines; typecheck and lint clean (4 old warnings in `lib/initializations/store.ts`).
- Looked at the rendered pages with the mocks on (Chromium from `@sparticuz/chromium`; Google Fonts is blocked there, so the screenshots use fallback fonts): step 1, step 2 at 1280 and 390 px, Account. Screenshots in `_to_delete/screenshots-044/`.
- Changes after looking: the step separator is hidden on narrow screens (it started the second row); below 900 px Back/Continue is fixed to the bottom (they were eight rows below the choice); band samples get `hyphens-auto` (`lang="de"`) so long compounds break at syllables.
- break-ui at 320 px with a 40-letter compound, a band with 2 samples, a band with none and coverage 0: no horizontal overflow, nothing clipped.
- The Account page got a layout with the top bar (it had none) and no onboarding redirect, so it stays reachable.
- Radix radio groups move focus in a timeout and select only while the arrow key is down; the keyboard test holds the key (`{ArrowDown>}`), as a real key press does.

## Check on your machine – 2026-12-02
- Redirect to onboarding, both steps, word colours on a video and Account → Change level all work.
- The Account page first showed "About 1 000" whatever was saved: `apps/web/.env.local` had `NEXT_PUBLIC_API_MOCKS=user,preferences`, so `GET /api/user` came from the mock while placement was real. Not a code bug; worth remembering when mixing mocked and real groups.
