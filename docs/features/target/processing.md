# Processing pipeline (target)

Runs on the server after a transfer. Design: `architecture-target/capture-flow.md`.

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| Store the raw track and enqueue a job | Backend | Server | ✅ | D-012; BullMQ on Redis, jobs carry IDs only (D-049). Storing done (change 014: gzipped, server-side SHA-256, `pending`); enqueuing done (change 019: job id = track id, data `{ trackId }`). |
| Parse json3 cues into lines (first step) | Backend | Server | ✅ | Change 019; raw lines until normalisation rewrites them |
| Normalisation as an edit list (punctuation, capitalisation, sentence boundaries) | Backend | Server | 🟡 | D-020, D-025. YouTube's punctuation is kept; a free rule joins "full stop + lowercase word" unless Wiktextract says it can be a verb (D-078, D-081); Built in change 023 (edit list in `tracks.normalisation`, safety net, model step for unpunctuated tracks); the join rule switches on with card [13]. The LLM step (D-064) runs only for unpunctuated tracks (D-077). Precondition for the grammar view. |
| ⏳ Word fix suggestions for misheard words | Backend + UI | Server, player | ⏳ | Bottom of the feature list (#69, D-076). Original text kept; suggested fixes visible to the user. |
| Linguistic analysis with spaCy, whole video | Backend | Server | ✅ | D-019, free. `sm` (D-050) in a sidecar service (D-102, change 024): lemma, POS, morphology, dependency per word; separable verbs joined; `lines.lemmas` filled. Lemmas corrected against the dictionary, particles joined only into dictionary verbs, older tracks re-analysed by analysis version (D-133, change 043) |
| Sentence translation via the provider interface | Backend | Server | ✅ | Change 027, D-106: numbered lines with context into the owner's native language; a failed translation leaves the video watchable. "Translate again" from the card menu or the watch page since change 028 (`POST /api/videos/:videoId/translation`); into another language is a follow-up (D-095). Line progress, time estimate and failure reasons in the toast, card and watch page since change 029 (D-110) |
| Lemma counts and search index update | Backend + Data | Server | 🟡 | Lemma counts per video since change 030 (D-111, start-up backfill for earlier videos); the full-text index for phrase search comes with C2 |
| Progress over SSE, retries, failed state the user can retry | UI + Backend | Library | ✅ | D-012, D-100. Backend done (change 019): separate worker process, 3 attempts resuming at the failed step, `GET /api/processing/events`, `POST /api/tracks/:trackId/retry`. UI: the toast, change 020 |
| Transfer quota (characters), AI quotas, monthly spend cap | Backend | Server | ✅ | D-022, D-101: 165,000 characters and 200 AI calls per user per day, $10 a month, enforced in Redis (change 022); `GET /api/usage` |
| Progress toast with steps (feature review #15) | UI | All signed-in pages | ✅ | Change 020: one toast per video (queued, stages, ready with "Open video", failed with Retry) |
| Translation engine fallback order (internal) (feature review #61) | Backend | Server | ⬜ | One model for now (D-050) |
| User-facing translation engine picker (feature review #63) | UI | Settings | ⏳ | Bottom of the list |
