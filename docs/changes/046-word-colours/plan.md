# 046 – Plan

## Approach
- **Contract** (`packages/contracts/src/preferences.ts`): `WORD_SWATCHES` (ids: coral, rose, peach, butter, lime, mint, lavender, stone), `WordColours = { mode: "background" | "text", unknown|learning|known|ignored: { on, swatch } }`, added to `UserPreferences` with defaults matching today (coral and butter on, mint and stone off, background). The PATCH body makes both groups optional (at least one), each field optional.
- **API** (`apps/api/src/preferences/preferences.ts`): `preferencesOf` parses `word_colours` field by field with fallbacks; `applyChange` merges per status. No migration (D-122).
- **Palette** (`apps/web/lib/words/colours.ts`): swatch id → `{ bg, ink }`; helpers for the CSS variables and for the class a status gets in subtitles (background or text) and transcript (text), or none when off.
- **Applying:** `useWordColourVariables()` sets `--unknown`, `--unknown-ink`, … (and new `--ignored`, `--ignored-ink` tokens, also in `tailwind-theme.css`) on `<html>` while the watch page, the settings dialog or the Account page is open, so popups in portals get them too. `SubtitleLines`, `TranscriptLine` and `StatusPicker` take their classes from the helpers; `PlacementPreview` keeps the default unknown look (onboarding comes before any setting).
- **Settings UI:** `components/features/settings/WordColoursSettings.tsx` (mode segmented control, status rows with sample, swatch radio group, switch, reset); `SettingsDialog.tsx` (Radix dialog, left menu with one item, full screen below 600 px) opened by a settings button in `WatchHeader`; Account page gets tabs "Account" / "Settings" (Radix tabs from `components/ui/tabs`).
- **Saving:** `useUpdatePreferences` (optimistic, rolls back on error) extended to `word_colours`.
- **Ranks:** `Rank` gets a third look: known → the known colour; rare/ignored → grey; worth → accent with dot (unchanged).

## Files touched
- `packages/contracts/src/preferences.ts` (+ test); `apps/api/src/preferences/*` (+ tests).
- `apps/web/app/theme.css`, `app/tailwind-theme.css`; `lib/words/colours.ts` (+ test); `hooks/usePreferences.ts`, new `hooks/useWordColourVariables.ts`; `components/features/settings/*`; `components/features/watch/{SubtitleLines,TranscriptLine,StatusPicker,WatchHeader,WordPopup}.tsx`; `components/features/account/AccountScreen.tsx`; mocks.

## Tests
- Contract and API merge; palette contrast; class helpers; settings component (mode, swatch, on/off, reset save the right change); dialog open/close and Esc; Account tab; subtitles/transcript follow the settings; rank looks.
