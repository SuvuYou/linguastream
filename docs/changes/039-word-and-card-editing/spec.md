# 039 – Edit words and cards, jump back to the saved moment
Status: done
Roadmap step: B6 (Trello Core card [25]; feature review #39, #40, #48; D-121)

## Goal
- **Your translation per meaning:** a saved word keeps your translations per dictionary sense (`vocabulary_words.sense_translations`: entry, sense number, the gloss it was written for, your text). Wherever that sense is picked (D-119), in any video, your text replaces the dictionary or Gemini gloss, marked "your translation". "Use for all meanings" writes `own_translation` instead, the fallback when no sense translation matches. A word with one sense treats that sense as picked. If a later dictionary import changes the sense's gloss, the old translation is ignored rather than shown on the wrong meaning.
- **Note per word** (`note`), shown in the details and on the card back.
- **Card front clip:** random from the saved places (as before) or always one chosen place (`cards.front_connection_id`, set to null when that connection is deleted).
- **API:** `GET /api/vocabulary/words/:wordId` (personal fields, front pin, the newest 50 places with the word highlighted) and `PATCH` with any of `own_translation`, `note`, `sense_translation` (one sense; `text: null` resets it to the dictionary), `front_connection_id`. Only the user's saved words; another word or another user's word is 404, a place of another word is 400. The word lookup returns `personal` for saved words; the review card carries `sense_translations`.
- **Review:** "Edit card" (key E) turns the card into the form in place: your translation with the dictionary gloss and "Reset to dictionary", "Use for all meanings", note, clip on the front. Ctrl/⌘ Enter saves, Esc cancels; grading keys are off while editing. The back gets "Open in video" (`/watch/:videoId?t=ms`).
- **Watch page details (saved words):** the gloss line with a pencil opens the same form inline in the sidebar; "Saved from" under the meanings lists each place with the word highlighted. A place in this video seeks; one in another video opens it at that moment.
- Not in this change: the card layout editor (needs lists, Essential), Vocabulary and Connections pages (Essential [13], [11]).

## Acceptance criteria
- [x] Contract, repository (Postgres), service, route, review and lookup tests; web tests for the form in review and in the details, Saved from, Open in video, mocks.
- [x] On your machine: `pnpm db:migrate`; save a word, open details, edit your translation and note, jump to a saved place; in Review press E, pin a clip, save, check the back and "Open in video".
