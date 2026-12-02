# Word data (D-010)

| Data | Source | Where | Cost |
|---|---|---|---|
| Meanings, POS, forms, gender, inflection tables, multiword expressions | Wiktextract (English Wiktionary as JSON) | Imported into Postgres | one-off import |
| Tokens, lemmas, morphology, dependency tree | **spaCy `de_core_news_sm`**, locally in the worker (D-019) | Whole video, on transfer | €0 |
| Frequency rank per lemma | FrequencyWords (OpenSubtitles), converted to lemma counts | Postgres table | one-off import |
| Translation track | Cheap LLM behind a provider interface, whole track at transfer (D-018, D-023) | Cached per video | ~$0.03 / 1-hour video on gemini-3.1-flash-lite |
| Sense in context | Gemini, choosing among dictionary senses | Cached per (user, lemma, sentence hash) | negligible |

Costs and reference figures: `architecture-target/cost.md`.

**Score sync to the extension:** the server expands the user's known lemmas into inflected forms and ships that set (~300–500 KB, or ~50 KB as a Bloom filter). The browser only does set membership (D-024). The score is approximate and labelled as such.

**Known constraint:** the score needs the player to have loaded a German track, which happens only when the user has captions switched on in that language. With captions off, the extension switches the German track on after a user action in the private instance (D-071) and asks the user to do it in the public edition.

**Instant layer:** a word click shows the line translation and the dictionary entry immediately from Postgres (target under 200 ms, measured with `Server-Timing`, D-113); the Gemini sense selection loads afterwards. No external call is on the critical path.

**Dictionary import (D-112):** `pnpm db:import-dictionary <kaikki .jsonl[.gz]> [de_50k.txt]` (`packages/db/src/dictionary/`) streams the kaikki.org file into `dictionary_entries` (entries with senses, flags `separable` / `reflexive` / `aux-sein`) and `dictionary_forms` (every written form → lemma, POS; auxiliaries are not forms), and ranks lemmas in `lemma_frequencies` from FrequencyWords (single-word forms; a form shared by several lemmas splits its count). One transaction per run replaces the language's rows. `word_lower` / `form_lower` give case-insensitive lookups.

**Word pack (D-058, D-060, D-112):** `GET /api/videos/:videoId/words`, computed on request: every counted lemma of the video (`video_lemma_counts`) with count, POS, gender, plural, flags, frequency rank and a short gloss (first sense, cut at `;` or `(`; the popup replaces it with the sense in context, D-119). The gloss is in the user's native language when `gloss_translations` has it, otherwise English (`gloss_language` says which). Lemmas missing from the dictionary come from `ai_word_entries` (`source: "ai"`, with compound parts). Both caches are shared by all users, keyed by text, and filled in the `index` step: one Gemini batch for missing words, batches of 80 for gloss translations (word, POS, English gloss and an example, D-065), within the spend cap; failures leave English or no gloss. The worker fills earlier videos at start-up.

**Coverage (D-134):** share of word uses from `video_lemma_counts`, joined to the user's `vocabulary_words` (known + ignored, learning, unknown; no row = unknown). `GET /api/videos` returns it per video (`apps/api/src/videos/videos.sql.ts`); the watch page computes it and the rank bands from the word pack (`coverageOf`, `rankBands`, `rankBandOf` in `packages/contracts/src/coverage.ts`; bands of 500 up to 4 000, 1 000 up to 8 000, 2 000 up to 16 000, then 16 001+, D-137).

**Uses in a video (D-135):** `GET /api/videos/:videoId/words/:lemma/uses` reads the lines of the newest ready track whose `lemmas` contain the lemma (GIN index) and returns each counted use (line index, word position, start time, line text, the word and its particle as marks). The Words tab opens word details at the first use; details list all of them.

**Lookup (D-113):** `GET /api/videos/:videoId/lines/:index/words/:i` (`apps/api/src/dictionary/word-lookup.*`): one query for the line of the newest ready track with its ready native translation, then entries, status and rank in parallel, then the cached gloss translation or AI entry. It also returns the lemma's forms with tags from `dictionary_forms` (index on language + lemma) for the details view (D-115). The line window's words carry the vocabulary lemma, and the word pack carries the user's status per word. Statuses: `PUT /api/vocabulary/status` (`apps/api/src/vocabulary/`).

**Sense in context (D-119):** `GET …/words/:i/sense` asks Gemini once per (user, lemma, sentence hash) for the sense number and a short native-language gloss, stored in `sense_picks`; `PUT` stores the learner's choice. Saved connections carry the pick as `meaning`.

**AI limiter:** per-user daily quotas and a global monthly cap in Redis; fall back to dictionary-only data.

**Proposal (not decided): cacheable small-popup lookups.** Serve the short glosses as a plain GET keyed by form, lemma, POS and languages, with a data version in the URL (`/api/words/gloss/v1?...`), `Cache-Control: public, max-age=31536000`, cached by Caddy or a CDN. A repeat lookup never leaves the browser; a dictionary re-import bumps the version. Language Reactor does this (`research/competitors/`).
