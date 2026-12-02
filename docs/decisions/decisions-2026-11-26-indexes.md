# Decisions 2026-11-26: indexes

## D-100 · Processing runs in a separate worker process, resumes at the failed step, and publishes only IDs · 2026-11-26 · accepted
**Decision:**
- The BullMQ worker is a second entry point of `apps/api` (`src/worker.ts`), started on its own (`dev:worker`, `start:worker`), so slow steps never block API requests.
- One `process-track` job per track, job id = track id, data `{ trackId }` only. Five named steps run in order; `tracks.progress` counts the finished ones, so a retry (automatic or the user's) resumes at the failed step and a paid step never runs twice for the same track.
- 3 attempts with exponential backoff (10 s, 20 s); errors that a retry can't fix (`invalid_track`, `empty_track`) fail at once. Failure reasons are error codes, never text from the track.
- Progress travels as BullMQ job progress to the API's `QueueEvents`, carrying only IDs and codes; the API adds the video title from Postgres before the SSE stream sends it. Postgres stays the source of truth for a track's state.
- If Redis is down, a capture is still stored as `pending`; the worker queues every pending track when it starts.
**Why:** a step-level resume keeps translation costs bounded (D-022); IDs-only jobs keep transcript text and titles out of Redis (D-049, privacy rules); a separate process matches the deployment plan (API and worker containers).

## D-099 · No music check in the private instance · 2026-11-26 · accepted
**Problem:** D-036 has the private instance warn on videos in YouTube's Music category. Spike 000 found the category is often missing and showed `Music` on non-music videos (F-04), and in practice the tag sits on most videos with any background track, copyrighted or not.
**Decision:** The private instance neither warns on nor refuses Music-category videos; the API and the extension don't read or send the category. The video-ID blocklist (D-036) stays on every deployment. The public edition's music rule is decided again if that edition is built.
**Why:** a warning on nearly every video teaches friends to ignore it, and the signal doesn't separate songs from videos with background music.
**Supersedes** the music part of D-036 for the private instance. The blocklist and the terms clause are unchanged.

## D-098 · Session cookie stays SameSite=Lax; CSRF is the API's Origin check · 2026-11-26 · accepted
**Problem:** `security.md` item 7 (D-082) asks for a `SameSite=Strict` session cookie. With `Strict`, arriving from an outside link (email, chat, another app) sends no cookie on that first request, so `proxy.ts` shows the sign-in page to a signed-in user until they reload.
**Decision:** The cookie stays `HttpOnly`, `Secure` (production) and `SameSite=Lax`. CSRF protection is the API's Origin check (change 009): every POST, PUT, PATCH or DELETE without an `Authorization` header must send an `Origin` equal to `WEB_ORIGIN`, or gets a 403. Requests with a bearer token (the extension) skip it.
**Why:** `Lax` already keeps the cookie off cross-site POSTs and fetches; the Origin check covers the rest. `Strict` would only add protection to GET requests, and no GET changes state.
**Supersedes** the `SameSite=Strict` part of D-082 (`security.md` item 7). The rest of D-082 is unchanged.

## D-097 · Indexes on the current model; foreign keys used by deletes are indexed · 2026-11-26 · accepted
**Decision:** Add the indexes measured in `changes/007-indexes/`: a GIN index on `lines.lemmas`, B-tree indexes on `connections` (word_id, video_id, line_id), `line_translations.line_id`, `deck_words.word_id`, `review_logs.card_id`, and `vocabulary_words` (user_id, saved_at DESC). Rule from now on: every foreign-key column that a cascade or set-null delete has to search gets an index, unless a unique key already starts with it.
**Why:** deleting a video took 3.4 s without the `connections.line_id` index (one table scan per deleted line) and 6 ms with it; rare-lemma search went from ~20 ms to 0.2 ms.
**Rejected:** copying `user_id` onto `cards` and `lines`. It only won for due cards (4–7 ms → 0.07 ms), lost on common-lemma pages and deletes, and duplicates a column on every line. Revisit for due cards if the instance grows to hundreds of users. Also rejected: an index for the subtitle time window (already 0.16 ms through the unique key).
