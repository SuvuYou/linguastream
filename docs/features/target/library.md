# Library (target)

Adding a YouTube video (by URL, capture, paste) is in `target/capture.md`.

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| Library on the new model: video cards with preparing / failed state and retry, search by title or channel, pages of 24 | UI + Backend | Library | ✅ | Change 025, `GET /api/videos`. YouTube thumbnails, gated by the consent prompt once it exists (D-105) |
| Delete a video from the library ("More actions" menu) | UI + Backend | Library | ✅ | Change 028, `DELETE /api/videos/:videoId`; connections stay (D-094). The menu also offers "Translate into <language>" |
| Type filter (YouTube / subtitle files) and sort | UI | Library | ⏳ | When subtitle import moves to the new model |
| Card details: % words known, saved count, last watched | UI | Library | 🟡 | % known: thin known / learning / unknown bar on the thumbnail with the %, change 048 (D-135). Saved count and last watched still to do |
| Local video + audio-only transcription | UI + Backend | Library | ⏳ | Postponed (D-066). D-040. Video plays from disk; audio extracted in the browser, transcribed, deleted. `architecture-target/upload-flow.md` |
| File fingerprint and "Locate file to play" | UI + Backend | Library, watch page | ⏳ | Postponed (D-066). D-040. No device tracking |
| Player for local files | UI | Watch page | ⏳ | Plyr (free library) or a plain `<video>`: UI choice only (D-040) |
| Subtitle file import (SRT/VTT, embedded MKV tracks) | UI + Backend | Library | 🟡 | SRT/VTT import exists; kept for the private instance and used instead of transcription when available (D-040) |
| Level per video: known %, difficulty band, "at my level" filter (feature review #55) | UI | Library | ⏳ | Discovery page, bottom of the list |
| Pick interests / channels for discovery (feature review #56) | UI | Onboarding | ⏳ | Discovery page, bottom of the list |
