# 037 – Review screen
Status: done
Roadmap step: B6 (Trello Core card [24]; D-042, D-047, D-063; D-118)

## Goal
- `/dashboard/study` shows the new review (the nav item is now "Review"); the legacy SM-2 Study page is no longer routed.
- **Front (German → meaning):** the saved clip in a YouTube player that plays only the line (start–end) with Play / Replay, and the sentence with the word marked. Without a connection: the first dictionary example with the word marked, else the word itself.
- **Front (meaning → German):** the meaning (own translation, gloss or AI gloss) and the sentence translation, with the word hidden in the German sentence.
- **Back:** the word, part of speech, meaning, the line's translation, the note, every sense with its example, AI parts for words missing from the dictionary, "Saved from N places". Meanings of the connections aren't marked yet (needs [21]).
- **Grading:** Again / Hard / Good / Easy with the next interval from the queue; keys Space (show / hide) and 1–4; the answer time is sent. Grade buttons use neutral surfaces and the accent for Good, never the status hues (DESIGN.md Reserved Hues Rule).
- **Session:** 20 cards per batch, the next batch is fetched when the last grade is saved; "n of m" progress; Undo last answer during the session and on the summary (counts per grade); "Nothing to review" state.
- **Backend:** `POST /api/review/cards/:cardId/undo` restores the card from its newest review log and deletes that log; the queue's connection carries `highlight` (the line's words with this lemma) so the front can mark inflected forms.
- The direction choice is remembered in the browser.

## Acceptance criteria
- [x] Undo (repository on Postgres, service, route) and highlight tests; review screen tests (clip, reveal, keys, direction, AI card, summary, undo, empty); interval formatting.
- [x] Checked rendered at 1440 px with mocks.
- [x] On your machine: review the words you saved, including Play on a clip, Undo and the summary.
