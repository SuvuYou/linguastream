# Capture and transfer (target)

The extension lives in a separate private repository and is given to friends directly (D-039).

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| Capture the caption track | UI | Extension on youtube.com; embedded player on our site (proposed) | ✅ | Passive copy of the player's own caption response (D-014). Needs captions on in the source language. Source track only (D-016). Capture inside our embed works (spike D-072). Captions on: player control in the private instance, a prompt in the public edition (D-071). Built in change 013: kept in the page until the transfer button sends it (card [5]). |
| Transfer button → full processing (feature review #52) | UI + Backend | Extension | 🟡 | "Open in LinguaStream" (D-021). Quota in characters (D-022); hidden if the video forbids embedding (D-027). API side done (change 014): `POST /api/captures` and the hash lookup. Button in the player bar (change 015): closed shadow root, `isTrusted` only; processing is card [6]. |
| Add YouTube video by URL | UI + Backend | Library | 🟡 | Today: oEmbed metadata only. Target (D-028, proposed): paste a URL → the video opens in the embedded player → the extension captures there. Spike passed (D-072). |
| Video-ID blocklist (no music check, D-099) | Backend + Compliance | Server | 🟡 | D-036. `blocked_videos`, checked by `/api/captures` and its lookup (change 014); entries added by SQL, no admin screen yet. The private instance has no music check (D-099). |
| Extension sign-in (token handoff) | Backend | Extension | ✅ | D-053. Changes 011 and 012: the popup opens the web app, which hands over a one-time code; web logout revokes. |
| "Paste transcript" fallback | UI | Library | ⬜ | Only if the extension method fails (D-014). Moved out of card [5] (change 015); the send button links to it once it exists. Also the only route for a video without a capture (D-029). |
