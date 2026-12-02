# Watching (legacy)

What the code does today, verified against commit `5e043e7` (2026-11-14). Fate: **Keep**, **Change**, **Disable** or **Remove**. Target: `features/target/watching.md`.

| Feature | Fate | Notes |
|---|---|---|
| YouTube player with custom subtitle overlay | Change | Since change 016 the watch page is `/watch/[videoId]` on the contracts, fed by mocks until card [15]; YouTube's own controls are hidden behind our control bar |
| Dual subtitles, per-track toggle and styling | Change | Both lines are shown; the per-track toggle and the styling settings left with the old page (change 016) |
| Subtitle sidebar: click to seek, auto-scroll, client-side filter | Keep | Rebuilt in change 016, lines grouped under time markers |
| Plyr player (used for Jellyfin playback) | Change | Candidate player for local video files (D-040); a plain `<video>` is the alternative. Since Foundation card [3] nothing feeds it a stream URL (the stream route returns 404); kept per D-066 |
