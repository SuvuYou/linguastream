# 032 – Word statuses and the word lookup endpoint
Status: done
Roadmap step: B5 backend (Trello Core card [18]; D-005, D-041, D-056, D-093; D-113)

## Problem
The watch page can't ask about a clicked word: the line window has no words, there is no lookup endpoint and no way to set a word's status. `vocabulary_words` exists since the data model (change 006) but nothing writes it.

## Goal
- **Words in the line window:** every line in `GET /api/videos/:videoId/lines` carries its words (`i`, `text`, `lemma`). `lemma` is the vocabulary word the token belongs to (a separable verb's particle gets the verb), `null` for punctuation, numbers and names – the same rule as the lemma counts (D-111).
- **Lookup:** `GET /api/videos/:videoId/lines/:index/words/:i` → the line and its translation (native language, ready translations only), the word as written with spaCy's POS and morphology, the lemma, the user's status, the frequency rank, the short gloss (native language when cached, else English; AI entry for words missing from the dictionary), and every dictionary entry for the lemma with all senses, exact spelling first. Names and punctuation answer with the line only.
- **Budget:** all from Postgres, no outside call. `Server-Timing: lookup;dur=<ms>` on every answer; the API logs the time at debug, and a warning (numbers only) over 200 ms.
- **Status:** `PUT /api/vocabulary/status` `{language, lemma, status}` upserts the user's row (`status_source = manual`). Setting `unknown` keeps the row, so a saved word's connections and card stay; no row means unknown.
- **Colouring:** every word in the word pack carries the user's status (`unknown` when there's no row).

## Out of scope
The popup and right-click (card [19]), the full view ([20]), sense in context ([21]), saving ([22]), mock handlers for the new routes (made with [19]).

## Acceptance criteria
- [x] Contracts with tests: `LineWord`, `WordLookup`, `lookupWordRoute`, `SetWordStatus`, `setWordStatusRoute`, `PackWord.status`.
- [x] Lookup service tested with fakes; both routes tested over HTTP (auth, 400, 403 Origin, 404, Server-Timing, slow warning).
- [x] Repositories on Postgres: line + translation, full entries, statuses per user.
- [x] On your machine: a lookup under 200 ms (`Server-Timing` in the browser's network tab), and a status change visible in the word pack.

## Decisions
1. Look up by video, line index and word position (D-113).
2. Statuses for colouring come in the word pack.
3. Setting `unknown` keeps the row.
4. The lookup returns all entries with all senses.
