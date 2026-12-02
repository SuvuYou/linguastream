# 032 – Tasks

- [x] 1. Contracts: `LineWord` in `Line`; `WordStatus`, `DictionaryEntry`, `WordLookup`, `lookupWordRoute`, `SetWordStatus`, `setWordStatusRoute`; `PackWord.status`.
- [x] 2. `vocabularyLemma` in `processing/index/lemma-counts.ts`, used by the line window and the lookup.
- [x] 3. `apps/api/src/vocabulary/`: repository (`statuses`, `status`, `setStatus`), `PUT /api/vocabulary/status`.
- [x] 4. `apps/api/src/dictionary/`: `WordLookupRepository` (one query: newest ready track, line, ready native translation), `DictionaryRepository.fullEntries`, `WordLookupService`, `WordLookupController` (Server-Timing, 200 ms warning).
- [x] 5. Word pack gets statuses; worker provides `VocabularyRepository`.
- [x] 6. Web mocks: fixture lines get invented words.
- [x] 7. Tests; docs, D-113.
- [x] 8. On your machine: the checks below.

## On your machine
1. `pnpm lint && pnpm typecheck && pnpm test`, and `pnpm --filter @linguastream/api test:integration`.
2. Signed in, open in the browser: `/api/videos/<id>/lines?from_ms=0&to_ms=60000` (lines now have `words`), then `/api/videos/<id>/lines/0/words/1`. The network tab's Timing shows `lookup` – expect well under 200 ms once warm.
3. Set a status from the browser console on the app's page:
   `fetch("/api/vocabulary/status", {method: "PUT", headers: {"Content-Type": "application/json"}, body: JSON.stringify({language: "de", lemma: "<a lemma from the lookup>", status: "known"})}).then(r => r.json())`
   then reload `/api/videos/<id>/words` and the lookup: the word shows `known`.

## Notes
- No schema change: `vocabulary_words` and its account-deletion cascade exist since change 006.
- Lemma case is spaCy's; statuses are case-sensitive (D-093), so "Essen" and "essen" are separate words.
- The language in `PUT` isn't checked against the user's learning language; only `de` has data now.
