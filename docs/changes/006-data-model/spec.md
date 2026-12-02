# 006 – Target data model
Status: done (indexes: card [7])
Roadmap step: A2 (Trello Foundation card [6]; indexes are card [7])

## Problem
The Prisma schema is the legacy app's: videos with Jellyfin and file columns, cards that belong to one deck and carry SM-2 fields and a copied context, a shared `WordProfile` table, no word statuses, no connections, no per-line word data, no dictionary. Fifteen migrations lead there. Tables are named after the models (`"MediaContent"`), so raw SQL needs quotes. Core (B0–B6) needs the model from `architecture-target/vocabulary-model.md` and the capture flow.

## Goal
One new baseline migration that creates the target model, tested with the integration setup from card [5]:
- Videos, caption tracks (raw json3 kept, D-070 hash key), lines with per-word JSON and lemma arrays (D-052), translations per language (D-095), lemma counts per video.
- One vocabulary per user, keyed by lemma (D-093), with status (D-041) and status source; connections (D-047, D-094); decks ↔ words (D-045); one FSRS card per word with a review log (D-004, D-092).
- The dictionary tables from spike 004 (D-086).

No data is migrated (D-092): the old migrations are deleted and replaced by the baseline.

## Diagram
`data-model.png` in this folder (user data; the dictionary tables have no links to it). Source: `data-model.mmd`. Labels say what happens to the child rows when the parent is deleted.

## Conventions (D-096)
- Prisma models in PascalCase with camelCase fields; tables and columns in snake_case, plural table names, via `@@map` / `@map`.
- IDs: UUID v7 (`@default(uuid(7))`), except the dictionary tables (integer identity).
- Timestamps: `timestamptz`, `created_at` default `now()`.
- Enums as Postgres enums, snake_case names.

## Tables

### Users and videos
**users**
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| firebase_uid | text | unique |
| email | text | unique |
| display_name | text? | |
| native_language | text | language of translations and glosses |
| learning_language | text | language of new videos and the vocabulary shown |
| is_admin | boolean | default false |
| created_at | timestamptz | |

**videos** – one per user and YouTube video. Nothing is shared between users (D-070).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid → users | cascade |
| youtube_video_id | text | unique with user_id |
| title | text | |
| channel_name | text? | |
| duration_ms | int? | |
| language | text | the video's spoken language |
| created_at | timestamptz | |

**tracks** – one processed caption track (D-070, `capture-flow.md`).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| video_id | uuid → videos | cascade |
| youtube_track_id | text | the player's track ID |
| language | text | |
| is_auto_captions | boolean | |
| raw_json3 | bytea | gzip of the captured json3, kept for reprocessing |
| content_hash | text | SHA-256 of the raw json3 (hex) |
| processing_version | int | bumped when spaCy, the rules or prompts change |
| status | processing_status | `pending`, `processing`, `ready`, `failed`: capture, normalisation, spaCy, counts |
| progress | int | 0–100 |
| error_code | text? | short code the UI turns into a message (`too_long`, `nlp_failed`, …); details go to logs |
| created_at, processed_at | timestamptz | processed_at nullable |

Unique: (video_id, youtube_track_id, content_hash, processing_version). The hash check (D-070) looks up by user through `videos`.

**lines**
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| track_id | uuid → tracks | cascade |
| index | int | unique with track_id |
| start_ms, end_ms | int | |
| text | text | normalised text shown |
| raw_text | text | captured text before normalisation |
| words | jsonb | per word: surface, lemma, POS, morphology, dep and head, character offsets, start time where known (D-052, D-081) |
| lemmas | text[] | the line's lemmas; GIN index in card [7] |

**track_translations** – one per track and language (D-095).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| track_id | uuid → tracks | cascade |
| language | text | unique with track_id |
| status | processing_status | same enum as tracks |
| progress | int | 0–100 |
| error_code | text? | e.g. `translation_timeout` |
| created_at | timestamptz | |

**line_translations**
| Column | Type | Notes |
|---|---|---|
| translation_id | uuid → track_translations | cascade |
| line_id | uuid → lines | cascade |
| text | text | |
Primary key (translation_id, line_id).

**video_lemma_counts** – one row per distinct lemma in a video (about 1–2 thousand for an hour). Coverage and the Words tab join it with the user's statuses.
| Column | Type | Notes |
|---|---|---|
| video_id | uuid → videos | cascade |
| lemma | text | |
| count | int | |
Primary key (video_id, lemma).

### Vocabulary and review
**vocabulary_words** – the user's relationship to a lemma: status for any lemma, `saved_at` for words in the notebook (D-093).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid → users | cascade |
| language | text | |
| lemma | text | case-sensitive (*Essen* ≠ *essen*); unique with user_id and language |
| status | word_status | `unknown`, `learning`, `known`, `ignored`; a lemma with no row counts as unknown |
| status_source | status_source | `manual`, `placement`, `save`; re-running placement only changes rows it set |
| saved_at | timestamptz? | set by Save; saving sets status `learning` (D-047) |
| own_translation | text? | overrides the dictionary gloss when set ("Reset to dictionary" clears it) |
| note | text? | |
| created_at, updated_at | timestamptz | |

**connections** – one saved moment of a word (D-047). Copies what it needs, so it survives its video (D-094).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| word_id | uuid → vocabulary_words | cascade |
| video_id | uuid? → videos | **set null** (D-094) |
| line_id | uuid? → lines | **set null**: reprocessing a track replaces its lines without losing connections |
| youtube_video_id | text | copy: the clip and the YouTube link keep working after the video is deleted |
| video_title | text | copy |
| start_ms, end_ms | int | the clip |
| sentence | text | copy of the line |
| translation | text? | copy of the line's translation as shown when saved |
| pos | text? | the word's part of speech here (D-093) |
| meaning | jsonb? | the dictionary sense of this occurrence when known (D-063, Q-34): copied gloss plus a reference to the entry and sense |
| grammar | jsonb | occurrence badges: tense, person, number, case (D-058) |
| created_at | timestamptz | |

**decks** (D-045)
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| user_id | uuid → users | cascade |
| name | text | unique with user_id |
| description, icon, color | text? | |
| created_at | timestamptz | |
The 50-deck limit (D-E8) is checked in code.

**deck_words** – primary key (deck_id, word_id); both cascade; `added_at`.

**cards** – one FSRS schedule per word (D-047), independent of status (D-041). Fields follow the FSRS library chosen in B6 (ts-fsrs).
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| word_id | uuid → vocabulary_words | unique, cascade; created on the first save |
| due | timestamptz | |
| stability, difficulty | double | |
| scheduled_days, learning_steps, reps, lapses | int | |
| state | card_state | `new`, `learning`, `review`, `relearning` |
| last_review | timestamptz? | |
| created_at | timestamptz | |

**review_logs**
| Column | Type | Notes |
|---|---|---|
| id | uuid | |
| card_id | uuid → cards | cascade |
| rating | smallint | 1–4 (Again, Hard, Good, Easy) |
| state_before | jsonb | the card's fields before the answer: "undo last answer" copies them back and deletes the row; FSRS tuning reads the log later |
| reviewed_at | timestamptz | |
| duration_ms | int? | |

### Dictionary (shared, imported in B3; from spike 004)
No foreign keys to or from user data: a word is a lemma string, and 3–15 % of lemmas are not in the dictionary (Q-40). Re-importing never touches user data.
- **dictionary_entries**: id (int identity), language, word, pos, gender?, plural?, flags text[], senses jsonb, sense_count.
- **dictionary_forms**: id (int identity), language, form, lemma, pos, tags text[].
- **lemma_frequencies**: language, word, count bigint, rank int; primary key (language, word).

## Delete rules
| Deleted | Also deleted | Kept |
|---|---|---|
| Account | everything the user owns | dictionary |
| Video | tracks, lines, translations, lemma counts | connections (video and line links set to null), words, cards, decks |
| Track (or reprocessing) | its lines and translations | connections (line link set to null; processing may re-link by time) |
| Word | its connections, card, review log, deck memberships | decks, videos |
| Connection | – | the word, even with no connections left |
| Deck | its memberships | the words |
| Card | its review log | the word |

## Scope
1. Delete `packages/db/prisma/migrations/*` and write the new schema; `prisma migrate dev --name baseline` creates the one migration.
2. Remove the legacy web code that reads the old models: server routes under `apps/web/app/api/` and the helpers, hooks and types they use. Screens are rebuilt on mocks (D-087) and call the API from B0.
3. Integration tests (card [5] setup) for the delete rules above, the unique keys and the enum defaults.
4. Docs: `architecture-target/vocabulary-model.md` and `backups-and-deletion.md`, `codebase-guide`, this folder's `plan.md` and `tasks.md`.

## Out of scope
- Indexes beyond primary and unique keys, with `EXPLAIN ANALYZE` numbers: card [7].
- The dictionary import itself (B3), glosses and sense caches (B3), study sessions (B6), user settings, the deletion log (D1).
- Re-linking connections to a re-added video or reprocessed lines (B2).

## Acceptance criteria
- [x] `packages/db/prisma/migrations/` holds one migration; `pnpm db:migrate` on an empty database applies it.
- [x] `pnpm test:integration` passes, with a test per row of the delete-rules table (25 tests).
- [x] `pnpm typecheck` passes with the legacy routes removed.
- [ ] `pnpm build` passes (not run yet).
- [x] Every table and column is snake_case in Postgres; every ID except the dictionary's is a UUID v7.

## Decisions
D-092 (baseline, no data kept), D-093 (lemma-keyed words), D-094 (connections survive their video), D-095 (translations per language), D-096 (naming and IDs). Open: Q-34 (how a connection gets its meaning).

## Notes from building
- One `processing_status` enum serves tracks and translations (same four values).
- Prisma generates the UUID v7 IDs, not Postgres (17 has no `uuidv7()`); raw-SQL inserts must supply them. `updated_at` likewise has no database default.
- Prisma writes array columns without `NOT NULL`; it always writes an array, so this only matters for raw SQL.
- `prisma migrate dev` does not run `prisma generate` in Prisma 7: run `db:generate` after a schema change, or the web app type-checks against the old client.
- Kept and updated: `api/auth/session` (new users get `nativeLanguage: "en"`, `learningLanguage: "de"`, no default deck), `api/user` (the JSON keeps the snake_case `CurrentUser` contract), `lib/firebase/session.ts`. Removed: 13 routes, `lib/db-helpers/`, the `db.*` test mocks. Legacy response types became plain interfaces in `types/index.ts`.
- Tests: `packages/db/test/delete-rules.test.ts` (14) and `constraints.test.ts` (11), built on `test/helpers/factories.ts`.

## Later additions
- `blocked_videos` (change 014): reported video IDs (D-036), checked before a capture is stored. No user data.
