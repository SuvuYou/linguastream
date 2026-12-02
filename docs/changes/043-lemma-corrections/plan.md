# 043 – Plan

## Approach

### 1. Dictionary correction in analysis (`processing/analyse/analyse.ts`)
- `applyTokens` stops joining particles itself. It records the `svp` link (`particle_of` candidate) and leaves both words with spaCy's lemma.
- New step `correctLemmas(words, lexicon)` after `applyTokens`, before the join:
  - spaCy POS → dictionary POS: `VERB`/`AUX` → `verb`, `ADJ` → `adj`, `ADV` → `adv`, `NOUN` → `noun` (the noun case keeps today's rule; `preferWrittenNouns` folds into this step).
  - A word keeps spaCy's lemma when it is a headword of that POS. Otherwise, when the form (lower-cased for non-nouns, as written for nouns) maps to exactly one lemma of that POS in `dictionary_forms`, that lemma wins.
- New step `joinParticles`: for each recorded `svp` pair, join only when `particle + verb lemma` is a `verb` headword. Otherwise both words keep their own lemmas and no `particle_of` is set. Without an imported dictionary the join stays unconditional, as today.
- `NounLexicon` becomes `LemmaLexicon { headwords(pos, words), lemmasOf(pos, forms) }`; `dictionaryNounLexicon` → `dictionaryLemmaLexicon`.

### 2. Dictionary lookups (`dictionary/dictionary.repository.ts`)
- `headwords(language, pos, words)`: the set of words that are entries of that POS (`word_lower` for non-nouns).
- `lemmasByForm(language, pos, forms)`: form → lemma when the form maps to exactly one lemma of that POS. `nounLemmas` becomes the noun case of these two.
- One query per POS per track (batched forms), not per word.

### 3. Analysis version
- `tracks.analysis_version INT NOT NULL DEFAULT 1`. Kept apart from `processing_version`, which is part of the capture dedupe key.
- `ANALYSIS_VERSION = 2` in `processing/analyse/analysis-version.ts`. The analyse step stores it with the analysis.

### 4. Re-analysis in the worker
- On start, before the existing word data backfill, the worker lists users with ready tracks below `ANALYSIS_VERSION` and handles them one user at a time, in the background (same pattern as `backfillWordData`, no new queue job type).
- Per user: analyse every outdated track in memory (NLP calls only, no writes). Then, in **one transaction**:
  - save words and lemma arrays (`updateLineWordsAndLemmas`);
  - set `analysis_version`;
  - move statuses (below).
  If the worker stops halfway, nothing for that user is written and the next start redoes it. Lemma counts and word packs are left to the existing start-up backfill, which runs right after and recomputes both for each video's newest ready track on every start (so a stop between the two is also repaired).
- Dry run: the same code with the transaction rolled back at the end (`saveReanalysis(..., { dryRun: true })`), so it reports exactly what the real run would do. Entry `src/reanalyse-dry-run.ts`, script `pnpm --filter @linguastream/api reanalyse:dry-run`.
- Line text, timings, translations and connections are not touched; words are matched by line index and word `i`, which re-analysis does not change.

### 5. Moving statuses
- From the old and new words of the user's tracks, collect each occurrence whose lemma changed: A → B. A split join gives A → the verb's lemma (the particle word's new lemma is ignored).
- Move A → B for that user and language only when:
  - every changed occurrence of A went to the same B, and
  - A no longer appears in any of the user's lines after re-analysis (so "A in some places, B in others" counts as ambiguous), and
  - the user has a `vocabulary_words` row for A and none for B.
- The move is `UPDATE vocabulary_words SET lemma = B` on that row, so status, saved state, own translation, connections and card come along. Two lemmas moving to the same B: the first moves, the second stays.
- Always scoped by `user_id`. Logged as counts only, no lemmas or text.

## Schema changes
- `20261202030000_analysis_version`: `ALTER TABLE tracks ADD COLUMN analysis_version INTEGER NOT NULL DEFAULT 1`.
- No new table with user data, so account deletion is unchanged.

## API changes
None. The word pack and lookups read the corrected lemmas.

## Files touched
- `apps/api/src/processing/analyse/analyse.ts`, `analyse.test.ts`, new `analysis-version.ts`
- `apps/api/src/dictionary/dictionary.repository.ts` (+ db test), `verb-lexicon.ts` (+ test)
- `apps/api/src/processing/steps/index.ts`, `track-processor.ts` (provider)
- `apps/api/src/processing/processing.repository.ts`, `processing.sql.ts` (+ db test)
- new `apps/api/src/processing/reanalyse/` (planner for moves + service), `processing-worker.ts`
- `packages/db/prisma/schema.prisma`, migration
- Docs: `features/target/` and `features/legacy/` processing, `architecture-target/` and `architecture-legacy/`, decision D-133, Essential queue, Trello [4a]

## Risks and rollback
- **Real data.** The move rewrites lemmas on your vocabulary rows. Before you start the worker on your library, I give you a dry-run query/script that lists the moves per user (counts plus lemma pairs, printed locally only) so you can check them. Take a `pg_dump` first; rollback is restoring it.
- **Stricter join drops real separable verbs missing from the dictionary.** They split into particle + verb. Acceptable (Q-18 territory); the dry run shows them.
- **NLP load at start:** one user at a time, tracks in sequence. The library is small.
- **Transaction size:** one user's library in one transaction; fine at friends scale. Noted for the public edition.

## Tests
- Unit (`analyse.test.ts`, fake lexicon): `muss` → `müssen`; participle and zu-infinitive; headword kept; ambiguous form kept; join only for dictionary verbs (`vollfreuen`, `rausmüssen`, `durchmuss`, `dasein` split; `anfangen` joined); no dictionary → join as today.
- Unit (move planner): moved, ambiguous, still present elsewhere, split join to verb.
- Postgres: `headwords` / `lemmasByForm`; status moves (moved, target exists, split join, ambiguous, other users untouched); re-analysis keeps text and translations and replaces words, lemmas, counts and version.
- Worker: picks up tracks below the version, skips current ones.
- On your machine: dry run, then the worker run and the change-042 query.
