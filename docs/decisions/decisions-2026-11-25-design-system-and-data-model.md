# Decisions 2026-11-25: design system and data model

## D-096 · Database naming and IDs · 2026-11-25 · accepted
**Decision:** Prisma models in PascalCase with camelCase fields; tables and columns in snake_case with plural table names (`@@map`, `@map`). IDs are UUID v7 (`uuid(7)`), except the imported dictionary tables (integer identity).
**Why:** raw SQL (lemma arrays, full-text search, `EXPLAIN ANALYZE`, `COPY`) needs no quoted names; UUID v7 values are time-ordered, so indexes stay compact, and cannot be guessed.
**Replaces** the legacy convention (PascalCase tables, snake_case fields, UUID v4 strings).

## D-095 · Line translations are stored per language and kept · 2026-11-25 · accepted
**Decision:** A track can have one translation per language (`track_translations`, `line_translations`), each with its own status, progress and error. When the user changes their native language, existing translations stay; the watch page offers "Translate into <language>" for a video that has no translation in the new language. Connections keep the translation they copied when saved.
**Why:** no bulk re-translation cost; switching back costs nothing; a failed translation is retried without re-running spaCy.
**Rejected:** a translation column on each line (one language only); a translation as a separate track (duplicates every line's timings); re-translating all tracks at once, or lazily on open.

## D-094 · Deleting a video keeps its connections · 2026-11-25 · accepted
**Decision:** Deleting a video from the library removes its tracks, lines, translations and lemma counts, but not its connections. A connection stores copies of the YouTube video ID, the video title, the sentence, its translation and the clip times, so it keeps working: the card front still plays the clip in the YouTube embed, connection lists show it as "Removed from your library", and it links to the moment on YouTube. Only opening it on the watch page is lost; adding the video again can re-link it. If YouTube removes the video, the card falls back to the sentence.
**Why:** removing a finished video from the library should not strip the user's cards of their examples.
**Supersedes** the line of D-047 "Deleting a video deletes its connections". Account deletion still deletes everything.

## D-093 · A vocabulary word is a lemma · 2026-11-25 · accepted
**Decision:** Vocabulary words are identified by (user, language, lemma), case-sensitive. Homographs with different parts of speech (*sein* verb and pronoun) are one word with one status and one card; each connection records its part of speech and meaning, so the card back marks the right ones. A learner who saves a word learns all its meanings.
**Why:** the per-line lemma arrays (D-052) hold lemmas only; spaCy's part of speech varies between occurrences (participles tagged as adjectives) and does not match Wiktionary's, so keying by part of speech would split one word into several.
**Refines** D-005 and D-052.

## D-092 · New baseline migration; no data is kept · 2026-11-25 · accepted
**Decision:** The target data model (`changes/006-data-model/spec.md`) replaces the legacy schema in one new baseline migration. The 15 legacy migrations are deleted and no data is converted: there is no data worth keeping. The legacy web routes that read the old tables are removed; screens are rebuilt on mocks (D-087).
**Updates** D-004: FSRS stays, the SM-2 conversion is dropped.

## D-091 · The Theme Studio file in the repo is the design source; the artifact mirrors it · 2026-11-25 · accepted
**Problem:** impeccable (card [4b]) edits design files in the repo, while D-089 named the claude.ai artifact as the reference. Two copies that can both change drift apart.
**Decision:**
1. `design/theme-studio.html` in the repo is the source of truth for the visual design. impeccable commands (critique, polish, colorize, …) and manual edits change this file.
2. The Theme Studio artifact (https://claude.ai/artifact/6s5x73XGns2eUGkGTRHWpF) is a mirror for viewing and sharing. After the file changes, it is republished to the same artifact, so its link (used on the Trello cards) stays the same. It is never edited directly.
3. `DESIGN.md` at the repo root describes the system in the Studio for impeccable and for building components. It is updated together with the Studio.
**Why:** impeccable works on local files and keeps its reports in `.impeccable/`; one editable copy avoids merging two versions.
**Refines** D-089 (the Studio stays the reference; only where it is edited changes).
