# 029 – Translation progress, errors and logging
Status: done
Roadmap step: B2/B4 follow-up to changes 027 and 028 (D-095, D-106; D-110)

## Problem
A translation job survived an API restart and kept going, but the frontend showed nothing: no progress, no time estimate, and nothing when Gemini kept returning errors.
- The worker published one "translate" step event at the start and nothing until the end.
- The SSE stream's opening state listed only unfinished tracks, so after a reconnect a translation of a ready track was invisible.
- A failed translation ended with a plain "ready" event; the toast said "Ready" and hid itself.
- Gemini failures surfaced as "Gemini failed on <model>" with no status; the worker logged one summary line at the very end.

## Goal
- **Progress:** after every translated chunk the worker saves `track_translations.progress` (lines done) and publishes a `step` event for `translate` with `progress: { done, total }`. The SSE stream's opening state includes open translations (pending/processing on ready tracks) with their saved progress, so a reload or reconnect shows where it is.
- **Errors with reasons:** translation errors are classified as `provider_unavailable` (Gemini answered with an error or timed out), `invalid_answer` (wrong number of lines even after a retry and splitting), `spend_cap`, or `internal`. They're stored on the translation (`error_code`) and published as a new `translation_failed` event. A busy provider (429/5xx/timeout) is retried after 5 s; a 4xx that won't change stops at once.
- **API:** `VideoDetail.translation` and `LibraryVideo.translation` gain `error_code` and `progress`.
- **Toast:** "Translating “title”" with "120 of 812 lines · about 3 min left" (estimated from the lines done since the toast first saw progress, after 5 s). On failure: "Couldn't translate", the reason, "Translate again" (not for `spend_cap`); a later "Ready" becomes "Ready without translation" and stays until closed.
- **Library card:** "Translating 56%" overlay while a ready video translates; "Translation failed: Gemini didn't answer" under the title.
- **Watch page:** "Translating 15% · 120 of 812 lines · about 3 min left" in the header, live from events; on failure the reason next to "Translate again".
- **Logs** (no text): `Track … → uk: translating 812 of 812 lines`, one line per failed try (`lines 80–119, try 1 failed: gemini-3.5-flash 503`), and the summary with status and error code. `GeminiCallError` carries model, HTTP status (or `timeout`) and whether retrying can help.

## Acceptance criteria
- [x] Contracts, worker, repository, SSE opening state, Gemini errors: tests (unit, Postgres, Redis).
- [x] Toast, library card, watch page: tests.
- [ ] By hand: translate a long video, reload mid-way, see the progress continue; with a wrong `GEMINI_API_KEY`, see "Couldn't translate" with the reason and the log lines.
