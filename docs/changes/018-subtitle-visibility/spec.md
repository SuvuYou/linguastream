# 018 – Show / blur / hide each subtitle track
Status: done
Roadmap step: B4 (Trello Core card [16], queue item 18, feature review #1)

## Problem
The watch page (016) always shows both lines. Listening practice needs the German line hidden or blurred, and reading practice the English one; the old page's per-track toggle left with it. Nothing about the viewer's choices is stored on the server yet.

## Goal
- A captions button in the control bar (Theme Studio: right side, after volume) opens the **Subtitle visibility** panel: floating glass above the control bar, one row per track ("German", "English", from the video's languages), each a radio group **Show / Blur / Hide**.
- **Blur** blurs the text (6 px) until the pointer is over that line, or it has keyboard focus, or it's tapped on touch.
- **Hide** removes the line. A hidden translation leaves only the German line; with both hidden the video has no subtitles.
- The same setting applies to the **transcript sidebar**: blurred text there unblurs on hover or focus of its line; hidden text isn't shown. With both hidden a line shows a muted "Hidden" placeholder so the list keeps its rhythm and stays clickable. The filter still searches hidden text.
- Videos without a translation show only the German row.
- Remembered per account: the panel saves right away (optimistic), and a failed save rolls back with a toast.
- The windowed line loading the card mentions already exists (016).

## Contracts
- `UserPreferences { subtitle_visibility: { original: Visibility, translation: Visibility } }`, `Visibility = "show" | "blur" | "hide"`, default show / show.
- `getPreferencesRoute`: `GET /api/preferences` → `UserPreferences`.
- `updatePreferencesRoute`: `PATCH /api/preferences`, body a partial (`subtitle_visibility` with either key) → `UserPreferences`.
- MSW group `preferences` keeps the state in memory. The table and the API route become a new backend card (account deletion and the data-model docs come with it).

## Out of scope
Subtitle styling (#5), text size, a keyboard shortcut for the panel, the player quick menu (#8).

## Acceptance criteria
- [x] Contracts with tests; MSW group.
- [x] Panel: opens from the button, Escape and outside click close it, focus returns to the button; radios keyboard-operable.
- [x] Video and transcript follow the setting; blur reveals on hover, focus and tap.
- [x] Optimistic save with rollback; the setting survives a reload (with mocks: within the session).
- [x] Tests; `pnpm lint && pnpm typecheck && pnpm test` pass.
- [x] Docs: `features/target/watching.md`, Core queue item 18; backend card [31] added.

## Decisions
1. Remembered on the account through the API (contract and mock now, backend later).
2. The transcript follows the same setting.
