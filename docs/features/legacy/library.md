# Library (legacy)

What the code does today, verified against commit `5e043e7` (2026-11-14). Rows marked **Removed** were taken out in Foundation card [3] (2026-11-24). Fate: **Keep**, **Change**, **Disable** or **Remove**. Target: `features/target/library.md`, `features/target/capture.md`.

| Feature | Fate | Notes |
|---|---|---|
| Personal library: `/dashboard/personal`, type filter, search, delete | Removed | Replaced by the library on the new model (change 025); the legacy components are unused and listed for deletion in its tasks |
| Add YouTube video by URL (oEmbed metadata only) | Removed | The add-video modal depended on yt-dlp and the local ingest, and `/api/youtube/info` fetched oEmbed from the server (against the "server never fetches from YouTube" rule). Capture returns with the extension (B1, D-028) |
| Subtitle file upload (SRT/VTT) | Removed | Was marked Keep, but `/api/subtitles/upload-file` only fed the local ingest. Returns with uploads (D-066, D-040) |
| Local ingest pipeline: `spawn-ingest` → `ml/ingest-subtitles.py` → WhisperX (transcription) + LibreTranslate (translation), plus the admin "configure subtitles" modal | Removed | Can't be deployed. Replaced by the queue + worker and the translation provider (D-023); self-hosted WhisperX not planned (D-030) |
| Server-side YouTube captions via yt-dlp (`/api/youtube/subtitles`) | Removed | D-007 |
| Jellyfin library (`/dashboard`, `/` redirects there), sync, admin "unregistered" mode, stream route | Removed | D-001. `/` and `/dashboard` now redirect to `/dashboard/personal`; `/api/watch/[id]/stream` is a stub that returns 404 so the Plyr players keep their data source (D-066) |
