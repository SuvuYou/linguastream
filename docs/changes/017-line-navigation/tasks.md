# 017 – Tasks

- [x] 1. `lineTargets` (previous / repeat / next start, snapping 250 ms ahead so a seek that lands just before a line start still counts as that line), with tests.
- [x] 2. `jump` in `useVideoPlayer`: seek and start playback.
- [x] 3. Buttons with tooltips (name + key) after play; A / S / D on `event.code`, ignored while typing, on key repeat and with Ctrl / Cmd / Alt; disabled at the ends and until the transcript and player are ready.
- [x] 4. A line jump resumes transcript following.
- [x] 5. Screen tests; docs.
- [x] 5a. Fixes after the first try by hand:
  - The subtitle, highlight and time lagged 0.5–1.5 s behind a jump: while YouTube was still seeking, the playback loop kept writing the old time back. The clock now holds the seek target until the player reports a time nearer the target than the old position (at most 2.5 s).
  - YouTube's buffering state counted as "paused", so the play button flickered during every seek. Only playing, paused and ended change it now.
  - A / S / D did nothing after clicking the video: focus was inside YouTube's iframe, which keeps key presses to itself. The iframe now takes no clicks and isn't in the tab order; a click on the video plays or pauses it.
  - The volume slider counted as a text field and swallowed the keys; only text-like inputs do now.
- [x] 6. `pnpm lint && pnpm typecheck && pnpm test` and a check by hand.
