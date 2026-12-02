# 046 – Word colour settings and rank colours
Status: done
Roadmap step: C1 (Trello Essential card [4]; feature review #33 basic; D-089, D-122)

## Problem
- Word status colours are fixed: unknown (coral) and learning (butter) are always on, known and ignored never coloured, and the subtitles always use a coloured background. Nothing can be changed.
- There is no settings screen in the app; the design has a Settings dialog (left menu: Languages, Word colours, Word popups, Subtitles, …) opened from the watch page header.
- Frequency ranks (`Rank` in `WordPopup.tsx`, also in the word details) show "worth learning" in the accent and everything else in grey; a known word's rank isn't marked known (D-089 asks for accent = worth learning, green = known, grey = rare).

## Goal
- **Settings, two ways in:**
  - a Settings dialog from a settings button in the watch page header, laid out as the design (menu on the left, section on the right; full screen on a phone). Its menu lists only the sections that exist: Word colours for now.
  - a "Settings" tab on the Account page next to the current rows, showing the same sections stacked.
  Both render one shared `WordColoursSettings` component.
- **Word colours section** (design "Settings: words", top half):
  - "Show the colour as": Background / Text colour. Applies to the video subtitles; the transcript always uses text colour (DESIGN.md).
  - One row per status (Unknown, Learning, Known, Ignored) with a sample word in its current look, a short description, the colour (preset swatches), on/off, and reset.
  - Defaults as today: unknown coral on, learning butter on, known mint off, ignored off.
  - Swatches: one shared preset palette of light colours, each with a tested dark ink (≥4.5:1). The accent's blue is left out (One Voice Rule).
- **Applied everywhere the status colour shows:** subtitles, transcript, the word popup's and details' status buttons, the sample row in settings. Implemented by setting the status colour variables (`--unknown`, `--unknown-ink`, …) from the settings on the watch page and the settings sections, and by skipping colours that are off.
- **Storage:** `users.preferences.word_colours` (JSONB, D-122): `mode`, and per status `on` and `swatch`. Read merges over defaults per field; an unknown swatch falls back to the default. `PATCH /api/preferences` takes a partial `word_colours`. No migration.
- **Rank colours (D-089):** wherever a rank number shows (word popup, word details): accent with a dot = worth learning (common, not known yet), the known colour = known, grey = rare or ignored.

## Out of scope
- The rest of the design's settings (word popups and gestures, popup size, "show translation on hover", subtitle styles, appearance).
- Free colour choice (decision 2).
- Status colours outside the watch page (review, vocabulary) unless they already read the same variables.

## Acceptance criteria
- [x] Contract and API: `word_colours` in preferences, merge and partial update tests, invalid values fall back.
- [x] Web: the dialog opens from the watch header and closes with Esc; the Account Settings tab shows the same section; changing mode, a swatch, on/off and reset updates the subtitles and transcript live and is saved; off statuses are not coloured; text mode in the subtitles.
- [x] Rank colours: worth, known and rare in the popup and details.
- [x] Every swatch's ink passes 4.5:1 (unit test computing contrast).
- [x] Look at the dialog, the Account tab and a coloured watch page, desktop and phone.
- [x] Docs: vocabulary and platform rows in `features/target/`, Essential queue [4], a decision for the settings placement and palette.
- [x] On your machine: change colours from the watch page, reload, they stay; the Account tab shows the same.

## Decisions (answered 2026-12-02)
1. **Where:** both — a Settings dialog from the watch page, and a Settings tab on the Account page, sharing one component.
2. **Colours:** preset swatches with tested inks, not a free picker.
