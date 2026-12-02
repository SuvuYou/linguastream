# 015 – Extension: "Send to LinguaStream" button in the YouTube player
Status: done
Roadmap step: B1 (Trello Core card [5])
Repositories: `linguastream_extension`.

## Problem
The extension holds the learning-language track of the video being watched (change 013) and the API accepts captures (change 014), but nothing connects them: there is no transfer button (#52, D-021), the extension doesn't read the video's title, channel, length or whether embedding is allowed (D-027), and it doesn't send its version (`security.md` item 5).

## Goal
A **Send to LinguaStream** button in the YouTube player's control bar, on youtube.com watch pages:
- **Can't be clicked by page scripts** (`security.md` item 1): it lives in a closed shadow root created by the isolated-world content script, and its handler ignores any event without `isTrusted`.
- **Hidden** when the player data says the video can't be embedded (`playableInEmbed: false`, D-027, D-072).
- **On click** (a trusted user action, so player control is allowed, D-071):
  1. signed out → opens sign-in (change 012);
  2. no learning-language track yet → switches captions on (change 013) and waits for the track; none arrives → "No German captions on this video";
  3. sends the track and the video's metadata to the background, which looks the hash up (D-070) and uploads only when new, with `X-Extension-Version` from the manifest.
- **States** shown next to the icon: sending…, sent ("It'll appear in your library"), already in your library, can't be added (blocked, 451), doesn't allow embedding (422), update the extension (426), too many sends (429), couldn't send (anything else, with retry). A 401 signs the extension out and shows sign in.

## Design
- **Hook (MAIN world):** also reads `playabilityStatus.playableInEmbed` from the player responses it already sees (`/youtubei/v1/player`, `ytInitialPlayerResponse`) and posts `{ videoId, playableInEmbed }`; nothing else from those responses, and never stream data. A new `video-info` command returns `getVideoData()` title and author and `getDuration()` for the current video.
- **Bridge (isolated world):** mounts the button host into `.ytp-right-controls` (before the settings button), re-mounts it when YouTube replaces the controls (MutationObserver) or navigates; button only in the top frame of youtube.com, not in embeds. All text set with `textContent` (`security.md` item 2).
- **Background:** `transfer` message → SHA-256 → `lookupCaptureRoute` → `createCaptureRoute`, mapping responses to the states above. The hook never talks to the API (`security.md` item 3).
- Look: the D-089 palette (accent `#83BAE7`, graphite label); matched to the Theme Studio drawing in the redesign.
- Logic in tested pure functions: response → state, state → label, metadata assembly, the isTrusted gate.

## Spike gaps
- **F-03** (video that forbids embedding): by hand with an own unlisted video with embedding off: button hidden; if forced through (e.g. stale player data), the API's 422 shows.

## Out of scope
- **Paste fallback** (D-014 method 1): the web app has no paste flow yet (feature "Paste transcript", ⬜). See decision 4.
- A link to the video in the library (the new library and watch pages come in B4).
- Processing after `pending` (card [6]); the progress toast (card [12]).
- The known-% badge on the video (D-021 capture surface, later).

## Acceptance criteria
- [ ] Button appears in the player bar on a watch page, survives in-app navigation, fullscreen and theater mode; absent on the home page, in embeds, and when `playableInEmbed` is false.
- [ ] A synthetic click from the page (`host.click()`, dispatched events) does nothing.
- [ ] With German captions on: one click → sent; second click → already in your library (lookup, no upload).
- [ ] With captions off: click → captions switch on → sent.
- [ ] Video without German captions: "No German captions on this video", nothing sent.
- [ ] Signed out: click opens the connect page.
- [ ] Blocked video (row in `blocked_videos`): "can't be added".
- [ ] `MIN_EXTENSION_VERSION` above the extension's: "update the extension".
- [ ] Unit tests for the pure functions; no `innerHTML`; no caption text in logs.
- [ ] Extension repo: lint, typecheck, test, build.
- [ ] Docs: capture feature (transfer ✅ once checked), Core queue item 6, `spike-follow-ups.md` F-03, `capture-flow.md` step 1.

## Decisions
1. Button in the player's control bar, closed shadow root, `isTrusted` check.
2. A click with no track switches captions on and sends when the track arrives.
3. Metadata from the player (`getVideoData`, `getDuration`); `playableInEmbed` from the player responses.
4. Paste fallback moves to the "Paste transcript" feature.
