# 042 – Save languages and level placement on the user
Status: done
Roadmap step: C1 (Trello Essential card [1]; feature review #53, #54; D-005, D-057, Q-05)

## Problem
- Every new user is created as English → German: `apps/web/app/api/auth/session/route.ts` hardcodes `nativeLanguage: "en"`, `learningLanguage: "de"`, and nothing can change them.
- There is no interface language on the user (D-057 keeps learning, native and UI languages separate).
- Every word starts as unknown, so a learner who knows 2 000 words sees almost every word of a video coloured as new (Q-05). D-005 asks for a placement step that marks the most frequent lemmas known, with `status_source = placement` (the enum value exists, nothing writes it yet).
- The app can't tell whether a user has been through onboarding, so card [2] has nothing to route on.

## Goal
Backend only; the onboarding screens are card [2].

- **Languages:** `PATCH /api/user` changes any of learning, native (translation) and interface language and returns the user. v1 values: learning `de`; native `en` or `uk`; interface `en` (D-057). With these values learning and native can't be the same, so there is no separate check. `GET /api/user` also returns `ui_language`, `placement_rank` and `onboarded`.
- **Bands:** `GET /api/placement` returns the bands of the design (Top 100, 101–300, 301–600, 601–1 000, 1 001–2 000, 2 001–4 000, 4 001–8 000) for the user's learning language. Each band has its rank range, 6 sample lemmas and the share of a typical text the words up to that band cover (from the frequency counts in `lemma_frequencies`), plus the user's current placement. Samples are spread evenly over the band and skip lemmas without a dictionary entry and names, so the same band always shows the same words.
- **Placement:** `PUT /api/placement` with the upper rank of a band, or 0 for "beginner", in one transaction:
  - marks every lemma up to that rank `known` with source `placement`, leaving any word that already has a row (set by hand, saved, ignored) as it is;
  - when the new level is lower than before, removes placement rows above it, except words that have been saved;
  - stores the rank and the onboarding time on the user; returns the rank and how many words placement now marks known.
- Placement never creates or changes cards (D-041).
- Account deletion: only new columns on `users`, and placement rows are `vocabulary_words`, which already go with the user.

## Out of scope
- The onboarding and level screens, the live preview line and routing new users into onboarding (card [2]).
- A separate ~20-word check around the chosen rank (Q-05's proposal): the sample words in each band are the check.
- More learning languages, and translating the interface.
- Placement per learning language: with German the only learning language, the rank sits on the user.

## Acceptance criteria
- [x] Contracts with tests: `CurrentUser` (new fields), `UpdateUser`, `PlacementBands`, `SetPlacement`.
- [x] Repository tests on Postgres: raising, lowering, the same level again, 0, and words set by hand, saved, ignored or `unknown` left alone.
- [x] Route tests: 401 without a session, 400 for a rank that is not a band edge or a language outside the v1 values, 403 from another origin.
- [x] Placing at 8 000 takes about 1 s on the imported dictionary: 1.03 s on your machine (back down to 1 000: 0.21 s). Accepted: a one-off onboarding action; going under 1 s would need a raw insert with database-made ids (notes).
- [x] Docs: vocabulary and account rows in `features/target/`, data model in `architecture-target/`, a decision answering Q-05, Essential queue rows [1].
- [x] On your machine: `pnpm db:migrate`; `PUT /api/placement` with 1 000, open a video: the most common words show as known.

## Decisions (answered 2026-12-02, recorded in `decisions/` when the change is done)
1. **Bands:** the 7 design bands plus "beginner" (0). The sample words in each band are the check; no separate ~20-word step. Answers Q-05.
2. **Lower level later:** placement words above the new level go back to unknown; saved words and words set by hand stay.
3. **Existing users:** `onboarded` starts false for everyone, so existing users see onboarding once when card [2] ships.
4. **v1 language values:** learning `de`; native `en` or `uk`; interface `en`.
