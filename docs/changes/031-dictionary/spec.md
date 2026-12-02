# 031 – Dictionary import and word packs
Status: done
Roadmap step: B3 (Trello Core card [13]; spike 004, D-058, D-060, D-065, D-081, D-086; answers Q-40, Q-41, Q-42; D-112)

## Problem
The dictionary tables from the data model (`dictionary_entries`, `dictionary_forms`, `lemma_frequencies`) are empty. Word lookup (B5) needs dictionary entries, short glosses in the learner's language, frequency ranks and a word pack per video. The join rule in normalisation (D-081) waits for the form index.

## Goal
- **Import** (`pnpm db:import-dictionary <kaikki German .jsonl[.gz]> <de_50k.txt>`, a Node script in `packages/db`): streams the kaikki.org German Wiktextract file and FrequencyWords, ported from spike 004 with its fixes (no auxiliaries as forms of every verb; separable verbs also from split forms like "fängt an"; streamed, not held in memory). Loads in batches inside one transaction (the old data stays readable until the end; re-runnable).
  - `dictionary_entries`: entries with real senses — word, POS, gender, plural, flags (separable, reflexive, aux-sein), senses (gloss, glosses, tags, example, example translation).
  - `dictionary_forms`: every written form → lemma and POS.
  - `lemma_frequencies`: FrequencyWords counts per lemma (single-word forms; a form shared by several lemmas splits its count), ranked.
  - New lowercase columns with indexes for case-insensitive lookup.
- **Word pack** (D-058), computed on request: `GET /api/videos/:videoId/words` → every counted lemma of the video (change 030) with POS, gender, plural, flags, a short gloss in the user's native language, the frequency rank, and where the gloss comes from (`dictionary` or `ai`).
  - Short gloss: the first sense's gloss, cut at the first `;` or `(` (Q-41: first sense for now; sense in context, card [21], fixes common words later).
  - **Native-language glosses** (D-060, D-065): translated from the English gloss by Gemini with the word, POS and an example, cached for everyone in `gloss_translations`. English glosses need no call.
  - **Missing words** (Q-40, Q-42): lemmas without an entry get one Gemini batch per video: a short gloss in the native language, kind of word, gender, and the parts of a compound (Schulter + Blick). Cached for everyone in `ai_word_entries` and marked as AI-made.
  - Both batches run in the `index` step after the lemma counts, within the spend cap; a failure is logged and leaves the word pack with English glosses or no gloss, never failing the video. The worker prepares packs for earlier videos at start-up. Nothing runs before the dictionary is imported.
- **Join rule on** (D-081): `VerbLexicon.canBeVerb(form)` from the form index, passed to normalisation. Earlier tracks keep their normalisation.

## Out of scope
The popup and full view (cards [19], [20]), word statuses and the fast lookup endpoint ([18]), sense in context ([21]), the attributions page (before the demo; Wiktextract is CC BY-SA).

## Acceptance criteria
- [x] Parser and frequency rules unit-tested on sample kaikki lines; import tested on Postgres.
- [x] Word pack, gloss translation and missing-word batches tested with fake Gemini; repository on Postgres.
- [x] On your machine: download the two files, run the import, open `/api/videos/<id>/words` for a video.
- [x] Docs: word-data architecture, target word lookup, cost, D-112 (answers Q-40–Q-42).

## Decisions
1. Node importer in `packages/db` (D-112).
2. Missing words and compounds: one Gemini batch per video, shared cache (Q-40, Q-42).
3. First sense as the default gloss until [21] (Q-41).
4. Word pack computed on request; only the shared caches are filled during processing.
