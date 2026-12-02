# Watching (target) ⚠ under discussion

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| YouTube player with custom subtitle overlay | UI | Watch page | ✅ | Check against YouTube's developer policies before the demo shows it publicly (Q-21). |
| Consent prompt before the YouTube player loads | UI + Compliance | Watch page | ⬜ | Guardrail 19. Required on the demo (D-038). |
| Dual subtitles, per-track toggle and styling | UI | Watch page | 🟡 | Both lines over the video (016); per-track show / blur / hide (018); styling comes with #5 |
| Subtitle sidebar: click to seek, auto-scroll, filter | UI | Watch page | ✅ | Rebuilt in change 016: follow pauses 5 s after a manual scroll, "Back to current line"; client-side filter, matches marked (change 041, D-123) |
| Sidebar tabs: Transcript and Words (coverage, collapsible rank bands of word chips grouped by uses) | UI | Watch page | ✅ | Change 048 (D-135, D-136); the Words tab appears once the word pack has words |
| Windowed subtitle loading | Backend | Watch page | ✅ | Client (016: 5-minute windows, the playhead's first) and API (021: `GET /api/videos/:videoId/lines`) done |
| Show / blur / hide per track, from one player control (feature review #1) | UI | Watch page | ✅ | Change 018: captions button → visibility panel; video and transcript follow it; saved in `users.preferences` via `GET`/`PATCH /api/preferences` (change 040, D-122) |
| Previous / repeat / next line, with keys (feature review #2) | UI | Watch page | ✅ | Change 017: buttons after play, keys A / S / D (physical keys), always start playback |
| Player + transcript sidebar layout, redesigned (feature review #4) | UI | Watch page | ✅ | Built in change 016 (`/watch/[videoId]`, own control bar: seek, play, time, speed, volume); real data since change 021. Design: Theme Studio, lines grouped under time markers (D-089) |
| Transcript text size S / M / L, set in the player settings panel and in Settings | UI | Watch page, Settings | ⬜ | D-089; 13 px default |
| Transcript: words coloured by status, current word highlighted, translation on hover (feature review #16) | UI | Watch page | ✅ | Colours change 033; current word (subtitles and transcript, auto-captioned videos only, D-128; can be turned off and recoloured in Settings, D-131, D-132) and hover translation change 045, D-127 |
| Playback modes: normal / pause after each line / repeat each line (feature review #3) | UI | Watch page | ⬜ | Polling: the pause lands within ~0.2 s of the line end |
| Subtitle style per track: size, colours, background colour and opacity, font, bold, outline, reset (feature review #5) | UI | Watch page | ⬜ | The basic styling left with the old page (change 016) |
| Number input with −/+ buttons that is also typeable (feature review #6) | UI | Settings | ⬜ | One shared component for the style settings |
| Action buttons on subtitle hover: replay line, copy, save line, breakdown (feature review #7) | UI | Watch page | ⬜ | Replay = the original clip, no AI voice |
| Player quick menu: tracks, blur, size, languages, speed, volume, playback mode, settings (feature review #8) | UI | Watch page | ⬜ |  |
| Pause while the pointer is over the subtitles (feature review #9) | UI | Watch page | ⬜ |  |
| A–B loop picked from transcript lines (feature review #10) | UI | Watch page | ⬜ |  |
| Collapsible sidebar with a transition (feature review #11) | UI | Watch page | ⬜ |  |
| Read-along: word-by-word highlight with styles (feature review #12) | UI | Watch page | ⬜ | Needs word timings; uploaded tracks may only allow line-level (D-073) |
| Hide controls when idle (feature review #13) | UI | Watch page | ⬜ |  |
| Fullscreen / theater mode with our subtitles (feature review #14) | UI | Watch page | ❔ | Research which route keeps our subtitles visible |

Word coloring, the ranked word list and coverage: `target/vocabulary.md`. Clickable words and the word panel: `target/word-lookup.md`.
