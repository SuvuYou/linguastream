# 016 – Watch page: player + transcript sidebar
Status: done
Roadmap step: B4 (Trello Core cards [14] and the matching part of [0])

## Problem
The watch page (`/watch/[mediaContentId]`) is legacy: it reads the old `MediaContent` model, calls routes removed in Foundation, and doesn't follow `DESIGN.md` or the Theme Studio's watch screen (D-089). Every later watch feature (subtitle control [16], line keys [17], word popup [19], word details [20]) sits on this page, so it comes first. There are no contracts for a video or its lines yet (D-087).

## Goal
A new watch page at `/watch/[videoId]` (`videos.id`), built on mock data until cards [15] and [6]–[11] serve real lines:
- **Header:** back to the library, the video title, channel and length (length in mono).
- **Player column:** the YouTube player with its own controls hidden; our subtitles over it: the learning-language line on a 78 % backing, the translation under it on 60 %, the target line the largest and brightest text on the page (Subtitles Win Rule). Under the video, our control bar: seek track, play/pause (Space), current time / length in mono, speed, volume. Buttons for later cards (prev/repeat/next, captions, theater, more) arrive with those cards.
- **Sidebar (min 360 px):** the transcript grouped under time markers (Theme Studio, variant E), each line with its translation; past lines dimmed, the current line on the 13 % accent tint; clicking a line seeks to it; the list follows playback and pauses following for a few seconds after the user scrolls, with a "Back to current line" control. A filter over the lines (the legacy page had one).
- **States:** loading, video not found, transcript still preparing (status `pending`/`processing`: video plays, sidebar says it's being prepared), preparation failed, no translation yet (only the German line).
- **Narrow (≤ 600 px container):** video and subtitles stick to the top, the transcript scrolls below and keeps following.

## Contracts (agreed with card [15])
- `getVideoRoute`: `GET /api/videos/:videoId` → `VideoDetail { id, youtube_video_id, title, channel_name, duration_ms, language, track: { id, language, is_auto_captions, status, line_count } | null, translation_language }`.
- `getLineWindowRoute`: `GET /api/videos/:videoId/lines?from_ms&to_ms` → `LineWindow { from_ms, to_ms, lines: [{ index, start_ms, end_ms, text, translation }] }`, window at most 10 minutes. The page loads the window around the playhead first, then the rest in the background, so the first lines show fast on long videos.
- MSW group `watch` with invented fixtures (synthetic German, an invented channel; DESIGN.md forbids real channels in mockups) and worst cases for break-ui: a long title, very long lines, a 3-hour video, no translation, preparing, failed. `NEXT_PUBLIC_MOCK_YOUTUBE_ID` picks which YouTube video the mock plays, so playback can be tested locally; real spike data stays in `mocks/fixtures/local/` (to be gitignored; it isn't yet).

## Design
- Built code-led inside the established world (DESIGN.md, "The Screening Room"); the Theme Studio "Reading" screen is the composition. Tokens only, Onest / JetBrains Mono, no new colours.
- Components in `components/features/watch/`: `WatchPage`, `WatchHeader`, `PlayerColumn` (YouTube IFrame API, `controls=0`), `SubtitleOverlay`, `ControlBar`, `TranscriptSidebar`, `TranscriptLine`. Playback time read with the existing animation-tick hook; current line by binary search over loaded lines.
- Data through `apiRequest` + TanStack Query hooks (`useVideo`, `useLineWindows`).
- Accessibility: German text marked `lang="de"`, translations `lang="en"`; control bar keyboard-operable; current line exposed as `aria-current`.

## Old page
Replaced and deleted: `app/watch/[mediaContentId]`, `components/pages/WatchPage`, `components/features/watch/*` (legacy), `components/features/player/*` if nothing else uses them, and their hooks and tests. The list is checked before deleting; nothing outside the watch page is touched.

## Out of scope
Subtitle show / blur / hide ([16]), prev / repeat / next and keys ([17]), word popup and details ([19], [20]), Words and Saved tabs, transcript text size, theater mode, line actions, A–B loop, consent prompt (demo), the backend routes ([15]).

## Acceptance criteria
- [x] Contracts with tests; MSW `watch` group with the normal fixture and the worst cases.
- [x] With mocks: the page plays, subtitles and the sidebar follow playback, a line click seeks, follow pauses on manual scroll and resumes.
- [x] Every state above renders; break-ui cases don't overflow or clip.
- [x] Screenshots at 1440 and 390 wide match the Theme Studio composition; the target subtitle is the largest text.
- [x] Component and hook tests; `pnpm lint && pnpm typecheck && pnpm test` pass (StudyCard failures are pre-existing).
- [x] Old page removed; nothing else broken.
- [x] Docs: `features/target/watching.md`, `features/legacy/watching.md`, Core queue item 16, `architecture-legacy/overview.md`.

## Decisions
1. Own control bar with only the working parts (play, seek, time, speed, volume).
2. Old page and components replaced and deleted.
3. Narrow screens: video on top, transcript below.
