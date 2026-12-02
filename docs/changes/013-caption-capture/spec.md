# 013 – Extension: capture YouTube caption tracks passively
Status: done
Roadmap step: B1 (Trello Core card [3])
Repositories: `linguastream_extension`, plus a small contract change here.

## Problem
The extension can sign in (change 012) but can't see captions. Spikes 000 and 001 proved how (D-072, D-074): a MAIN-world hook copies the caption file YouTube's player loads (`/api/timedtext`, json3), and player control can switch on the learning-language track in the private instance (D-071). Nothing of that is in the real extension. The extension also doesn't know the user's learning language: `/api/user` doesn't return it.

## Goal
On a YouTube watch page (and in YouTube embeds, for D-028 later), the extension holds the **latest learning-language caption track of the video the user is watching**, ready for the transfer button (card [5]) to send. It:
- copies only responses the player already loaded (method 3), XHR and `fetch`; makes no requests to YouTube; never reads stream data (`legal/extension-capture-methods.md` rules 12–14);
- keeps only a track whose video is the main player's current video (hover previews load captions too, F-06), whose language matches the learning language, and which is not a translation (`tlang`);
- prefers nothing by itself: it captures whatever learning-language track the player loaded last, so the user's own choice wins (D-073);
- **switches on** the learning-language track once, on a user action, in the private instance (D-071): method A (player caption methods) first, B (CC button and settings menu) as fallback, uploaded before auto-generated, never an auto-translated option (F-06 guard). It never switches again for that video (D-073) and never restores the previous setting (D-075);
- keeps the track only in memory in the page's content script, until the page goes away. Nothing is sent anywhere in this card.

## Design
**Main repository**
- `CurrentUser` contract gains `learning_language`; `/api/user` returns it; fixtures and tests follow.

**Extension**
- `manifest`: content scripts on `https://www.youtube.com/*` and `https://www.youtube-nocookie.com/*`, `all_frames`, `document_start`: `hook.js` in the MAIN world, `bridge.js` in the isolated world. No new permissions.
- `src/hook/` (MAIN world): wraps `XMLHttpRequest.prototype.open/send` and `fetch`; for `/api/timedtext` with `fmt=json3` posts `{ videoId, lang, kind, tlang, raw }`; for `/youtubei/v1/player` and `ytInitialPlayerResponse` posts the video's id, title and caption track list only. Answers `enable` commands from the bridge with player control.
- `src/bridge/` (isolated world): treats every window message as untrusted (page scripts share that window, `security.md` item 3): checks `event.source`, validates with Zod (no channel id: page scripts can read anything the hook knows, so it would add nothing), caps `raw` at 5 MB and requires it to parse as json3. Holds the current track per video. Answers the popup (`chrome.tabs.sendMessage`).
- Learning language: the background asks `/api/user` and caches it in `chrome.storage.session`; the bridge asks the background.
- **Popup** on a YouTube tab, signed in: "German captions ready (uploaded, 412 lines)" or "No German captions loaded", and **Turn on German captions** (the user action for D-071 until the transfer button exists). Also shows the track's SHA-256, for F-11.
- Logic in pure functions with tests: timedtext URL → track meta, json3 checks, track picking (method A list), menu option picking (method B labels, translation guard), message validation, main-video filter.

## Spike gaps
- **F-11** (same track, same bytes): done by hand with this card's popup hash: capture one track three times (reload, other browser, next day) and compare. Decides whether card [4] hashes the raw file or normalised events.
- **F-03** (video that forbids embedding): belongs to the embed flow and the embeddability check, card [4].

## Out of scope
- Sending the track: `POST /api/captures` (card [4]) and the button in the player (card [5]).
- Capture from our own embed page (D-028) beyond the content scripts already running in YouTube frames.
- Music check, blocklist, minimum version (card [4]); AI-dub detection (Q-36).

## Acceptance criteria
- [ ] Main repo: `/api/user` returns `learning_language`; contract, mocks and tests updated.
- [ ] Captions on by the user (German video): popup shows the track ready; kind and line count right.
- [ ] Captions off: **Turn on German captions** switches them on (A, or B when A's methods are missing) and the popup shows the track; uploaded chosen over auto when both exist.
- [ ] Video without German: popup says no German captions; no auto-translated track is switched on.
- [ ] User changes the track after the switch: the extension doesn't switch back; an English track is not kept; switching back to German by hand is captured.
- [ ] Hover previews on the home page don't replace the watched video's track.
- [ ] In-app navigation to another video: the old track is dropped.
- [ ] Unit tests for the pure functions above, including forged messages (wrong channel, wrong shape, oversized, not json3).
- [ ] No caption text in any log.
- [ ] Both repos: lint, typecheck, test, build.
- [ ] Docs: capture feature (capture → 🟡), Core queue item 4, `spike-follow-ups.md` (F-11 result, F-03 moved), `architecture-target/capture-flow.md` (where the track lives).

## Decisions
1. The popup button is the user action for switching captions until the transfer button (card [5]).
2. The track stays in the page's content-script memory, for now.
3. `learning_language` added to `CurrentUser`.
4. F-03 moves to card [4].
5. The kept track stays when the user turns captions off; the popup toggles the player's captions on (learning-language track) and off, independent of the kept track. Nothing is fetched by the extension either way.
