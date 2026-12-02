# 044 – Onboarding: languages, then level by frequency band
Status: done
Roadmap step: C1 (Trello Essential card [2]; feature review #53, #54; D-057, D-124, D-125)

## Problem
- The API for languages and placement exists since change 042 (`PATCH /api/user`, `GET`/`PUT /api/placement`), but nothing in the web app calls it: every user is still English → German at placement "none", and every word starts unknown.
- New users land in the library without choosing anything; `onboarded` is false for every user and nothing reads it.
- The Account page is a stub (`app/account/page.tsx` renders "Account"), and the account menu doesn't link to it, so there is nowhere to change languages or level later.

## Goal
- **Routing:** a signed-in user with `onboarded = false` who opens the library, decks, review or a watch page is sent to `/onboarding` by a server-side redirect in those layouts (no flash of the library). Sign-in, the Account page and onboarding itself are not redirected.
- **Step 1, Languages** (`/onboarding`): "I'm learning German" (the only v1 choice, shown, not a picker), "Translations in" English or Ukrainian, interface English (shown). Continue saves with `PATCH /api/user` and goes to step 2. Steps shown at the top as in the design, without the third "Extension" step.
- **Step 2, Your level** (`/onboarding/level`), as in the design: rows per band with their sample words; clicking a row selects it and colours the rows above as known; a "Beginner" choice for 0; the current placement is preselected. Beside it, the preview: a typical video line with words above the chosen band in the unknown colour, "You would know about N words" and the coverage bar and percent from the API. Continue saves with `PUT /api/placement` and goes to the library (or back to `next` when it came from Account). Back returns to step 1.
- **Preview data from the API:** `GET /api/placement` gains `preview`: a fixed German sentence (the one in the design) as words, each with its frequency rank or null (names and words outside the list are never coloured). The words and their lemmas are a constant in the API; ranks come from `lemma_frequencies`.
- **Account page:** a "Languages" row ("Learning German, translations in English", Change → step 1) and a "Level" row ("About 1 000 words" or "Beginner", Change → step 2 with `next=/account`). The account menu gets an "Account" item.
- After placement the watch page shows the new statuses (the word statuses query is invalidated).
- Keyboard and screen readers: the bands are a radio group (arrow keys move, Enter/Space choose), as in the design markup.

## Out of scope
- An extension step (decision 4).
- The rest of the Account page in the design (profile, theme, usage, delete account).
- Interface translation.

## Acceptance criteria
- [x] Contract: `PlacementBands.preview` with tests; API test for the preview ranks (Postgres) and the route; MSW fixture.
- [x] Web tests: redirect for a not-onboarded user and none for an onboarded one; step 1 saves and moves on; step 2 preselects the current rank, colours rows and the preview line, shows coverage, saves and goes to the library or `next`; keyboard on the radio group; Account rows link to the steps; error states (save fails → message, stays on the step).
- [x] break-ui pass: long sample words, a band with fewer than 6 samples, coverage 0, narrow phone width.
- [x] Docs: account and vocabulary rows in `features/target/`, Essential queue [2], a decision for the onboarding routing.
- [x] On your machine: set `onboarded_at` to null for your user, open the library → onboarding; finish it → library, common words known on a video; Account → Change level → back to Account.

## Decisions (answered 2026-12-02)
1. **Preview ranks:** from the API (`preview` on `GET /api/placement`), not hardcoded in the web app.
2. **Routing:** server-side redirect in the layouts.
3. **Account page:** Languages and Level rows in this card, plus the menu item.
4. **Extension step:** left out; onboarding ends after the level.
