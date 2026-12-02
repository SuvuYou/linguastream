# 040 – Store user preferences
Status: done
Roadmap step: B4 (Trello Core card [31], backend for [16] / change 018; D-122)

## Goal
- `users.preferences` (JSONB, default `{}`) holds the user's settings. Reading merges what is stored over the defaults (show / show), field by field; an unknown or invalid value falls back to its default, so a new setting needs no migration.
- `GET /api/preferences` returns the full preferences; `PATCH /api/preferences` takes the partial change defined in `packages/contracts/src/preferences.ts` (at least one track, strict object), merges it and returns the full preferences. 401 without a session, 400 for anything else in the body, 403 from another origin.
- The web app already calls both routes (`usePreferences`); with the API running it no longer needs the MSW `preferences` group.
- Account deletion: the column lives on the user row, so it goes with it.

## Acceptance criteria
- [x] Merge tests, repository test (Postgres), route tests.
- [x] On your machine: `pnpm db:migrate`; turn the English track to blur in the player, reload: it stays blurred.
