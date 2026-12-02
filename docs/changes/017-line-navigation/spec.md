# 017 – Previous / repeat / next line, with keys
Status: done
Roadmap step: B4 (Trello Core card [17], queue item 19, feature review #2)

## Problem
On the watch page (change 016) the only ways to move are the seek bar and clicking a transcript line. Re-hearing a sentence means dragging back by hand; learners do this constantly. Language Reactor's previous / repeat / next buttons with keys are the model (feature review #2).

## Goal
- Three buttons in the control bar right after play, as in the Theme Studio control bar: **Previous line (A)**, **Repeat line (S)**, **Next line (D)**. Tooltips show the name and the key in mono.
- Keys work anywhere on the page except while typing (filter field), like Space. Matched by physical key (`event.code`), so they sit in the same place on QWERTZ and AZERTY.
- "Current line" is the last line that started at the playhead (the same rule as the highlight), so in a gap between lines Repeat replays the line just heard.
- Previous on the first line and Next on the last line do nothing; the buttons are disabled there. All three are disabled until the transcript is ready.
- Seeking by line resumes following in the transcript, like a click on a line.

## Contracts
None. Uses the loaded `LineWindow` lines.

## Out of scope
Playback modes (pause after / repeat each line, #3), A–B loop (#10), arrow-key seeking, remapping keys.

## Acceptance criteria
- [x] Buttons and keys move to the right line start; disabled at the ends and while the transcript isn't ready.
- [x] Keys ignored while typing and on key repeat.
- [x] Tests for the line maths and the screen; `pnpm lint && pnpm typecheck && pnpm test` pass.
- [x] Docs: `features/target/watching.md`, Core queue item 19.

## Decisions
1. Previous always goes to the line before; Repeat is the way to restart the current one.
2. All three start playback when the video is paused.
3. Only A / S / D. Arrow keys keep seeking ±5 s on the focused seek bar.
