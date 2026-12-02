# 016 – Tasks

- [x] 1. Contracts `getVideoRoute`, `getLineWindowRoute` with tests (`packages/contracts/src/watch.ts`).
- [x] 2. `mockRoute` fixture functions get `{ params, url }`; `undefined` answers 404. MSW group `watch` with the normal video and the worst cases (long, no translation, preparing, failed).
- [x] 3. Line helpers (current line by binary search, time markers, windows around the playhead, filter), playback clock, `VideoPlayer` interface over the YouTube IFrame API.
- [x] 4. Hooks `useVideo`, `useLineWindows`, `useVideoPlayer`.
- [x] 5. Screen: header, video stage with subtitles, control bar, transcript panel, every state; route `/watch/[videoId]`.
- [x] 6. Tests for the screen, hooks, player adapter and mocks; coverage thresholds pass.
- [x] 7. `mocks/fixtures/local/` gitignored; `NEXT_PUBLIC_MOCK_YOUTUBE_ID` in `.env.example`.
- [x] 8. Delete the old page (list in notes). Nothing references it any more.
- [x] 8a. `pnpm lint && pnpm typecheck && pnpm test` on the dev machine.
- [x] 9. Design finish: screenshots at 1440 and 390 (title and channel truncate, filter slides in from the icon). `impeccable detect` did not run: the skill's `scripts/` folder only holds `VERSION`, the detector is missing.
- [x] 10. By hand: `NEXT_PUBLIC_API_MOCKS=watch,user`, open `/watch/0190f3c2-7d1a-7c00-8a00-000000000001` (and `…02` to `…05`).

## Notes
- Names differ from the spec: `WatchScreen` (the spec's `WatchPage`), `VideoStage` (`PlayerColumn`), `SubtitleLines` (`SubtitleOverlay`; the legacy `SubtitleOverlay` stays for `OverlayPlayer`), `TranscriptPanel` (`TranscriptSidebar`).
- Playback time comes from a small clock store fed by one rAF loop while playing, not from `useAnimationTick`: only the subtitle, the time and the current transcript line re-render.
- The frontend half of queue item 17 (windowed loading) is done here: 5-minute windows, the one around the playhead first. The API side comes with card [15].
- Links to `/watch/<id>` in the library, deck and study cards still pass legacy `media_content_id`s; they land on "not in your library" until B0/B1 move them to `videos.id`.
- Legacy files to delete: `app/watch/[mediaContentId]/`, `components/pages/WatchPage.tsx`, `components/features/player/YouTubePlayer.tsx`, and in `components/features/watch/`: `DetailsSection`, `Header`, `SidebarSubtitleSection`, `SubtitleList`, `SubtitleListSkeleton`, `SubtitleRow`, `SubtitleSettings`, `SubtitleSidebar`, `WordProfilePanel/`, plus `hooks/useWatchData`, `hooks/useWatchLanguages`, `hooks/useWordProfile`, each with its test. Kept: `SubtitleOverlay`, `useSubtitleTrack`, `Player`, `PlayerSmall`, `YouTubePlayerSmall`, `OverlayPlayer`, `useWordDefinition`, and `subtitleSettings` in the store (used by `SubtitleOverlay`).
- `app/reset.css` is imported outside a CSS layer, so its `text-wrap: balance` (headings) and `text-wrap: pretty` (`p`) beat Tailwind utilities: `truncate` and `whitespace-nowrap` do nothing on `h1`–`h6` and `p`. The watch header works around it with an inner `span`. Not fixed here.
