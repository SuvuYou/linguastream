# 028 – Translate and delete videos; review fixes (prompts, SQL, start-up, security)
Status: done
Roadmap step: B4 follow-ups to changes 025 and 027 (D-095, D-106; D-107, D-108, D-109)

## Problem
- Videos sent before change 027, or whose translation failed, had no way to get a translation (027 left "Translate again" for later).
- Nothing could be removed from the library.
- After `pnpm dev` was started before Docker, the API and worker exited (Postgres/Redis unreachable) and the library showed stale "Waiting to prepare" cards with no error.
- Review findings:
  - AI prompts lived in three places in two languages (punctuation in German inside `normalise/punctuate.ts`, translation in English in `translate/`, definition inside `definition.service.ts`, always answering in English). The Gemini client sat in `definition/` although processing uses it.
  - Raw SQL statements sat inline in repository methods (D-085: one place per module).
  - Worker logs said only "ProcessingError internal" without the step or reason.
  - `POST /api/auth/session` accepted requests from any origin and any sign-in age; anyone with a Firebase account could create a user.
  - Express sent `X-Powered-By`; per-IP rate limits behind the local proxy saw only the proxy.

## Goal
- **Translate on demand:** `POST /api/videos/:videoId/translation` (202) marks the owner's-language translation `pending` and queues a `translate-track` job (job id `translate-<trackId>`), which runs only the translate step on a ready track and resumes at the missing lines. Refused (409) when the track isn't ready, the video needs no translation, or it's already translated. `VideoDetail` and `LibraryVideo` gain `translation: { language, status: none | pending | processing | ready | failed } | null`. The worker re-queues open translations when it starts.
  - Library card: a "⋯" menu (Open, Translate into <language> / Translate again, Delete from library). Watch page: a "Translate into <language>" button in the header, "Translating…" while it runs; the page reloads the video and its lines when a processing event for it ends.
- **Delete:** `DELETE /api/videos/:videoId` removes the user's video with its tracks, lines, translations and lemma counts; connections stay (D-094). Confirm dialog on the card.
- **Prompts in one place (D-107):** `apps/api/src/ai/` holds the Gemini client and `prompts/` (punctuation, translation, definition, language names). All instructions in English; German only where it's data. The definition prompt answers in the user's native language and keeps the user's text in a JSON message separate from the instructions.
- **SQL in one place:** `processing/processing.sql.ts` holds the three bulk statements as `Prisma.sql` builders.
- **Start-up (D-108):** API and worker wait for Postgres and Redis before starting, retrying every 3 s with a log line saying what to start ("Waiting for Postgres (ECONNREFUSED): start it with `docker compose up -d` …"). Failed tracks log the step and a reason ("failed at analyse on attempt 2: internal, NLP service unreachable at http://localhost:8100 (ECONNREFUSED)"), never text. The library shows "Can't reach the server right now" above a stale list, and "Couldn't reach the server" when nothing loaded.
- **Security (D-109):**
  - The session route accepts only same-origin requests (Origin = `WEB_ORIGIN`, or the request's own origin when unset) and only a sign-in from the last 5 minutes, with revoked tokens refused (Firebase's session-cookie guidance).
  - Sign-up is limited in the Firebase console (no code allowlist): disable "Enable create (sign-up)" for email/password and keep only providers your friends use; add accounts by hand.
  - API: `X-Powered-By` off; `trust proxy` = loopback (the local Next.js proxy). Before D1, set it to Caddy's address.

## Out of scope
- Content Security Policy (security rule 11) — still to do before D1.
- Translating into a language other than the owner's native language.
- Bulk delete / clear library.

## Acceptance criteria
- [x] API: translate and delete routes (controller with fakes, repository on Postgres, translate job through Redis), start-up wait (unit and real services), error descriptions, session route, hardening headers.
- [x] Web: card menu, delete dialog, watch-page button, refresh on events, server-unreachable states; tests.
- [x] Prompts and SQL moved, tests for every prompt builder and parser.
- [ ] On your machine: the checks; translate an old video from the card and from the watch page; delete one; start `pnpm dev` with Docker stopped, then start Docker, and see both processes come up.
