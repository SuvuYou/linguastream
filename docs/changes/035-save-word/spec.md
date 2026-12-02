# 035 – Save a word as a vocabulary word + connection
Status: done
Roadmap step: B6 (Trello Core card [22]; D-045, D-047, D-093; D-116)

## Goal
- `POST /api/videos/:videoId/lines/:index/words/:i/save` (same position as the lookup, D-113). The server reads the line and the word's lemma itself; names, numbers and punctuation answer 404.
- In one transaction: create or reuse the vocabulary word (`saved_at` set on first save), create its card if missing (one FSRS card per word, D-047), add a connection (video, line, YouTube ID, title, line times, sentence, translation in the native language, spaCy POS, morphology as `grammar`; `meaning` stays empty until card [21]).
- Status: unknown or ignored → learning (`status_source = save`); learning and known stay.
- The same line twice adds no second connection (`already_saved: true`); another line adds one.
- Answer: `{language, lemma, status, connections, already_saved}`. The lookup gains `connections` and `saved_here`.
- Frontend: Save in the popup and the details view; toast "Saved "Hund"" or "already saved from this line"; the button becomes "Saved from this line"; the details footer shows "Saved from N places"; the status colour follows.
- Decks: none yet. Saved words live in the vocabulary only; lists/decks on the new model come with E3.

## Acceptance criteria
- [x] Repository on Postgres (create, reuse, one connection per line, status rules), service, route (auth, Origin, 404) and contract tests; watch screen test for saving.
- [x] On your machine: save a word twice from one line and once from another; check `vocabulary_words`, `cards` and `connections`.
