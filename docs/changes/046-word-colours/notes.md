# 046 – Notes

## Implementation – 2026-12-02
- Checks in the Linux copy: contracts 63 tests, API 52 files / 332 tests + preferences on Postgres, web 91 / 556 with coverage ≈89.9 % lines; CI typecheck and lint clean (4 old warnings in `store.ts`).
- `mergePreferences` moved into `packages/contracts`: the API, the web app's optimistic update and the MSW mock had their own copies of the merge.
- The settings' sample words take their colours inline from the palette, not from the page variables, so the section looks right on the Account page too (only the watch page sets the variables).
- Looked at it with mocks in Chromium: dialog on desktop and phone (full screen), Account Settings tab, watch page in text mode with known words on. Fixed after looking: the status labels didn't line up because the sample words differ in width; samples now sit in their own column. Screenshots in `_to_delete/screenshots-046/`.
- With "Known" on, most of a transcript turns mint for a learner who knows most words; that is what the switch means, and it is off by default.

## More colours – 2026-12-02
- After your look: the palette grew from 8 to 30 swatches (10 families × soft / medium / vivid, D-130); the first 8 keep their values. All pass the contrast test (lowest 5.3:1).
- The picker became a popover with a grid (one column per family, radio group, swatch names for screen readers) instead of a menu list, which would have been 30 rows long.
- Web 91 files / 578 tests, contracts 63, API preferences tests pass; CI typecheck clean. Screenshots `6-picker.png`, `7-picker-phone.png`.

## Spoken-word switch – 2026-12-02
- Asked for: a setting to turn off the current-word underline. `mark_spoken_word` (boolean, default true) in preferences and `mergePreferences`; a switch "Mark the word being spoken" in the Word colours section; the watch page marks a word only when it is on and the track has automatic captions (D-131).
- Web 91 files / 579 tests, API 333, contracts 64, preferences on Postgres; CI typecheck and lint clean.

## Spoken-word colour – 2026-12-02
- `spoken_word_colour` (`accent` or a swatch, default `accent`) in preferences and `mergePreferences`; `--spoken` (theme default `var(--primary)`) drives the underline in the subtitles and transcript; the picker on the "Mark the word being spoken" row adds "Accent (default)" above the grid (D-132).
- **Mistake and repair:** to add the Accent option I replaced the whole `SwatchPicker`, which dropped your hover preview from commit `2694153` (250 ms hover shows the swatch name). Restored from git and re-applied only the Accent option and the wider value type on top; `git diff HEAD` on the file now shows just those.
- Web 91 files / 581 tests, API preferences tests and Postgres, contracts 65; CI typecheck and lint clean. Screenshot `8-spoken-picker.png`.

## Check on your machine – 2026-12-02
- Settings dialog and Account tab, colours, palette, spoken-word switch and colour work.
