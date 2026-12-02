# 031 – Tasks

- [x] 1. Schema and migration `20261127170000_dictionary_import`: `word_lower` / `form_lower` with indexes, `gloss_translations`, `ai_word_entries`.
- [x] 2. `packages/db/src/dictionary/`: `wiktextract.ts` (line parser, frequency lines), `import.ts` (one transaction, 2,000-row batches, lemma ranks); `scripts/import-dictionary.mjs`; `pnpm db:import-dictionary`.
- [x] 3. Contract `getWordPackRoute` (`GET /api/videos/:videoId/words`, `WordPack`, `PackWord`).
- [x] 4. Prompts `ai/prompts/glosses.ts` (gloss translation, missing words with compound parts).
- [x] 5. `apps/api/src/dictionary/`: `DictionaryRepository`, `WordPackRepository`, `WordPackService` (`build`, `prepare`), `GeminiWordAi`, `dictionaryVerbLexicon`.
- [x] 6. Wiring: the index step calls `prepare` after the counts; the join rule gets the form index; the worker start-up fills word data for earlier videos (`backfillWordData`); the words route on `VideosController`.
- [x] 7. Tests: parser and import (Postgres), prompts, word pack, service with fake Gemini, both repositories (Postgres), verb lexicon, index step, words route.
- [x] 8. Docs, D-112.
- [x] 9. On your machine: download, import, check (below).

## On your machine
1. Download into a folder outside the repo (e.g. `F:\data\`):
   - kaikki.org → Dictionaries → German → "All word senses" JSONL (`kaikki.org-dictionary-German.jsonl.gz`, ~1 GB unpacked; the `.gz` works as is).
   - FrequencyWords `content/2018/de/de_50k.txt` (github.com/hermitdave/FrequencyWords).
2. `docker compose up -d`, then `pnpm db:migrate` (applies `20261127170000_dictionary_import`).
3. `pnpm db:import-dictionary F:\data\kaikki.org-dictionary-German.jsonl.gz F:\data\de_50k.txt` – a few minutes; prints entry, form and ranked-lemma counts.
4. Restart `pnpm dev`: the worker log shows "Word data checked for N of M video(s)" and, per video, missing words described and glosses translated.
5. Open `/api/videos/<id>/words` while signed in: words in count order, `source: "dictionary"` with a gloss in your native language, `"ai"` for compounds and new words, a `rank` for common words.

## Notes
- Gemini spend: one missing-word batch (≤60 words, ≤300 per video) plus gloss batches (80 per call) per video, all cached for everyone; the second video costs far less than the first.
- Tracks processed before the import keep their normalisation; the join rule applies from the next track (D-081).
- `packages/db` gained no lint script; unchanged from before.
- Attribution page for Wiktextract (CC BY-SA) and FrequencyWords (MIT / CC BY-SA) is still needed before the demo.
