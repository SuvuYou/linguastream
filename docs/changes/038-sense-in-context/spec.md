# 038 – Meaning in context
Status: done
Roadmap step: B5 (Trello Core card [21]; D-010, D-063; answers Q-34; D-119)

## Goal
- **Pick on lookup:** `GET /api/videos/:videoId/lines/:index/words/:i/sense`. The popup and details show the dictionary at once; this loads after. Words with one sense need no call (`source: "single"`), words without an entry answer `no_entry`.
- **One Gemini call** (`ai/prompts/sense.ts`, English instruction, sentence and senses as data): the numbered senses of every entry for the lemma, the sentence and the word as written; Gemini answers the sense number and a one-to-four-word translation of the word as used here, in the native language. The popup shows that gloss marked "in this sentence" (fixes "aber" → "again").
- **Cache per user** (D-070): `sense_picks(user_id, language, lemma, sentence_hash)`; the sentence is stored only as a SHA-256 hash. Account deletion cascades.
- **Limits:** the per-user daily AI quota and the monthly cap apply; at a limit the answer is `limit` and the popup keeps the dictionary gloss; a Gemini failure answers `unavailable`.
- **Learner's choice:** `PUT …/sense` `{entry_word, entry_pos, sense_index}` from "This one" in the details view; it replaces the pick for that sentence (`source: "user"`). An unknown sense is 400.
- **Connections:** saving stores the pick as the connection's `meaning`; a later pick fills saved connections from that line that have none; the learner's choice overwrites. The review card marks the connection's meaning "In this clip".

## Acceptance criteria
- [x] Prompt, service (cache, single, no entry, limit, failure, choice), routes, repository (Postgres, cascade) and contract tests; popup, details and review tests.
- [ ] On your machine: `pnpm db:migrate`; click "aber" or another word with several senses, see "in this sentence", choose another sense in details, save, review.
