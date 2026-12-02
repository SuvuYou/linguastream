# Decisions

One file per day: `decisions-{date}-{topic}.md`, where the topic sums up that day. Inside a file, entries are newest first. New decisions go into the file for the day they are made (create it if needed). The topic sums up the whole day, so it may be renamed at the end of the day; update the links when it is. IDs (D-0xx) keep counting across days and are how other docs refer to decisions. Each entry: what was decided, why, and what it replaced. Never edit an old entry's decision; add a new entry that supersedes it. Legal reasoning is research, not legal advice; open legal points are listed in `legal/unverified-assumptions.md`.

## Index

Newest first.

| ID (links to the day file) | Decision | Date | Status |
|---|---|---|---|
| [D-137](decisions-2026-11-27-quotas.md) | Rank bands widen with rank; all bands start closed; word chips without a default background | 2026-12-02 | accepted |
| [D-136](decisions-2026-11-27-quotas.md) | Words tab: collapsible rank bands of word chips grouped by uses; a word opens the subtitle popup | 2026-12-02 | accepted (band default and chip look superseded by D-137) |
| [D-135](decisions-2026-11-27-quotas.md) | Words tab: distinct-word counts under the bar; a word opens details with its uses in the video; library cards get a coverage bar | 2026-12-02 | accepted (list layout and opening details superseded by D-136) |
| [D-134](decisions-2026-11-27-quotas.md) | Coverage counts word uses; known includes ignored; the watch page reuses the word pack | 2026-12-02 | accepted (band width superseded by D-137) |
| [D-133](decisions-2026-11-27-quotas.md) | Lemmas are corrected against the dictionary; tracks carry an analysis version | 2026-12-02 | accepted |
| [D-132](decisions-2026-11-27-quotas.md) | The spoken-word mark has its own colour | 2026-12-02 | accepted |
| [D-131](decisions-2026-11-27-quotas.md) | The spoken-word mark can be turned off | 2026-12-02 | accepted |
| [D-130](decisions-2026-11-27-quotas.md) | Word colour palette: 10 colour families, 3 shades each | 2026-12-02 | accepted |
| [D-129](decisions-2026-11-27-quotas.md) | Word colours: preset swatches, settings in a dialog and on Account, stored in preferences | 2026-12-02 | accepted (palette widened by D-130) |
| [D-128](decisions-2026-11-27-quotas.md) | No current-word mark on hand-made captions | 2026-12-02 | accepted |
| [D-127](decisions-2026-11-27-quotas.md) | Current word from word timings, estimated where captions have none; hover translation found from the pointer | 2026-12-02 | accepted (estimate for hand-made captions superseded by D-128) |
| [D-126](decisions-2026-11-27-quotas.md) | Onboarding: server redirect, two steps, preview from the API | 2026-12-02 | accepted |
| [D-125](decisions-2026-11-27-quotas.md) | v1 language values: learning German; native English or Ukrainian; interface English | 2026-12-02 | accepted |
| [D-124](decisions-2026-11-27-quotas.md) | Placement by frequency band; the band's sample words are the check (answers Q-05) | 2026-12-02 | accepted |
| [D-123](decisions-2026-11-27-quotas.md) | Transcript filter matches are a neutral chip, not accent or a status hue | 2026-12-02 | accepted |
| [D-122](decisions-2026-11-27-quotas.md) | User preferences live in a JSONB column on users, merged over defaults | 2026-12-02 | accepted |
| [D-121](decisions-2026-11-27-quotas.md) | Your translation belongs to a meaning, the note to the word; the card front can be pinned | 2026-12-02 | accepted |
| [D-120](decisions-2026-11-27-quotas.md) | Nouns keep their written form as lemma when the dictionary has it as a noun | 2026-12-02 | superseded by D-133 |
| [D-119](decisions-2026-11-27-quotas.md) | Meaning in context: Gemini picks on lookup, the learner can change it | 2026-12-01 | accepted |
| [D-118](decisions-2026-11-27-quotas.md) | Review replaces Study; clips play only their line; undo restores the logged state | 2026-12-01 | accepted |
| [D-117](decisions-2026-11-27-quotas.md) | FSRS-6 via ts-fsrs on the server; the queue carries everything the card needs | 2026-12-01 | accepted |
| [D-116](decisions-2026-11-27-quotas.md) | Saving: one connection per line, known words stay known, no decks yet | 2026-12-01 | accepted |
| [D-115](decisions-2026-11-27-quotas.md) | Word details replace the transcript in the sidebar; tabs only with data | 2026-11-27 | accepted |
| [D-114](decisions-2026-11-27-quotas.md) | Word popup on the video; colours on the video and in the transcript; pause while reading | 2026-11-27 | accepted |
| [D-113](decisions-2026-11-27-quotas.md) | Word lookup by line and word position; statuses travel in the word pack | 2026-11-27 | accepted |
| [D-112](decisions-2026-11-27-quotas.md) | Dictionary import in Node; missing words and compounds from one Gemini batch per video; first sense as the default gloss | 2026-11-27 | accepted |
| [D-111](decisions-2026-11-27-quotas.md) | Lemma counts leave out names and count separable verbs once; full-text index waits for C2 | 2026-11-27 | accepted |
| [D-110](decisions-2026-11-27-quotas.md) | Translation reports progress per chunk and fails with a reason | 2026-11-27 | accepted |
| [D-109](decisions-2026-11-27-quotas.md) | Sign-in hardening: same-origin, recent sign-in; sign-up closed in Firebase | 2026-11-27 | accepted |
| [D-108](decisions-2026-11-27-quotas.md) | API and worker wait for Postgres and Redis at start-up | 2026-11-27 | accepted |
| [D-107](decisions-2026-11-27-quotas.md) | AI prompts live in `apps/api/src/ai/prompts`, written in English | 2026-11-27 | accepted |
| [D-106](decisions-2026-11-27-quotas.md) | Translation: numbered lines with context; a failed translation doesn't block the video | 2026-11-27 | accepted |
| [D-105](decisions-2026-11-27-quotas.md) | Library thumbnails load like the YouTube player: freely in the private instance, after consent elsewhere | 2026-11-27 | accepted |
| [D-104](decisions-2026-11-27-quotas.md) | Signed-in pages use a top bar, not a sidebar | 2026-11-27 | accepted |
| [D-103](decisions-2026-11-27-quotas.md) | Library cards show no YouTube thumbnails until the YouTube consent exists | 2026-11-27 | superseded by D-105 |
| [D-102](decisions-2026-11-27-quotas.md) | spaCy runs as a sidecar service | 2026-11-27 | accepted |
| [D-101](decisions-2026-11-27-quotas.md) | Quota units and limits: characters per day, AI calls per day, $10 monthly cap | 2026-11-27 | accepted |
| [D-100](decisions-2026-11-26-indexes.md) | Processing: separate worker process, resume at the failed step, IDs-only jobs | 2026-11-26 | accepted |
| [D-099](decisions-2026-11-26-indexes.md) | No music check in the private instance | 2026-11-26 | accepted |
| [D-098](decisions-2026-11-26-indexes.md) | Session cookie stays SameSite=Lax; CSRF is the API's Origin check | 2026-11-26 | accepted |
| [D-097](decisions-2026-11-26-indexes.md) | Indexes on the current model; foreign keys used by deletes are indexed | 2026-11-26 | accepted |
| [D-096](decisions-2026-11-25-design-system-and-data-model.md) | Database naming (snake_case tables, camelCase code) and UUID v7 IDs | 2026-11-25 | accepted |
| [D-095](decisions-2026-11-25-design-system-and-data-model.md) | Line translations are stored per language and kept | 2026-11-25 | accepted |
| [D-094](decisions-2026-11-25-design-system-and-data-model.md) | Deleting a video keeps its connections | 2026-11-25 | accepted |
| [D-093](decisions-2026-11-25-design-system-and-data-model.md) | A vocabulary word is a lemma | 2026-11-25 | accepted |
| [D-092](decisions-2026-11-25-design-system-and-data-model.md) | New baseline migration; no data is kept | 2026-11-25 | accepted |
| [D-091](decisions-2026-11-25-design-system-and-data-model.md) | The Theme Studio file in the repo is the design source; the artifact mirrors it | 2026-11-25 | accepted |
| [D-090](decisions-2026-11-21-parallel-frontend-and-trello.md) | The roadmap follows the study plan: Foundation needs only Block B; deployment moves to Demo | 2026-11-21 | accepted |
| [D-089](decisions-2026-11-21-parallel-frontend-and-trello.md) | Visual design: graphite with a blue accent; the Theme Studio is the reference | 2026-11-21 | accepted |
| [D-088](decisions-2026-11-21-parallel-frontend-and-trello.md) | Trello boards track the build order of every section | 2026-11-21 | accepted |
| [D-087](decisions-2026-11-21-parallel-frontend-and-trello.md) | Frontend built on mock data in parallel with the backend | 2026-11-21 | accepted |
| [D-086](decisions-2026-11-20-spikes-done.md) | Word-data spike closed; gap decisions made during development | 2026-11-20 | accepted |
| [D-085](decisions-2026-11-20-spikes-done.md) | Prisma stays the database library | 2026-11-20 | accepted |
| [D-084](decisions-2026-11-20-spikes-done.md) | Rejected punctuation chunks keep their punctuation; long runs split at pauses | 2026-11-20 | accepted |
| [D-083](decisions-2026-11-20-spikes-done.md) | Spike follow-ups and a word-data spike before the feature order | 2026-11-20 | accepted |
| [D-082](decisions-2026-11-20-spikes-done.md) | Security requirements | 2026-11-20 | accepted (SameSite part superseded by D-098) |
| [D-081](decisions-2026-11-20-spikes-done.md) | The join rule checks verbs with Wiktextract; spaCy always runs after normalisation | 2026-11-20 | accepted |
| [D-080](decisions-2026-11-20-spikes-done.md) | Revocation checked on every API call, cached briefly per user | 2026-11-20 | accepted |
| [D-079](decisions-2026-11-20-spikes-done.md) | Extension sign-in spike 003 done | 2026-11-20 | accepted |
| [D-078](decisions-2026-11-20-spikes-done.md) | Punctuation spike 002 done; the join rule skips verbs | 2026-11-20 | accepted (verb check via Wiktextract: D-081) |
| [D-077](decisions-2026-11-20-spikes-done.md) | Use YouTube's punctuation; the LLM step only for unpunctuated tracks | 2026-11-20 | accepted (rule refined by D-078) |
| [D-076](decisions-2026-11-20-spikes-done.md) | Misheard words: visible fix suggestions, bottom of the feature list | 2026-11-20 | accepted |
| [D-075](decisions-2026-11-19-capture-spike.md) | Never restore the caption setting after capture | 2026-11-19 | accepted |
| [D-074](decisions-2026-11-19-capture-spike.md) | Player control spike 001 done | 2026-11-19 | accepted |
| [D-073](decisions-2026-11-19-capture-spike.md) | Uploaded German captions first; the user's own track choice wins | 2026-11-19 | accepted |
| [D-072](decisions-2026-11-19-capture-spike.md) | Capture spike 000 done | 2026-11-19 | accepted |
| [D-071](decisions-2026-11-19-capture-spike.md) | Switching captions on: player control in the private instance, a prompt in the public edition | 2026-11-19 | accepted |
| [D-070](decisions-2026-11-18-competitor-research.md) | Caption hash check is per user | 2026-11-18 | accepted |
| [D-069](decisions-2026-11-17-backend-and-word-data.md) | D-043 limits confirmed | 2026-11-17 | accepted |
| [D-068](decisions-2026-11-17-backend-and-word-data.md) | Corrections to earlier entries | 2026-11-17 | accepted |
| [D-067](decisions-2026-11-17-backend-and-word-data.md) | Word search uses lemma arrays; full-text search only for free-text phrases | 2026-11-17 | accepted |
| [D-066](decisions-2026-11-17-backend-and-word-data.md) | Uploads postponed; a privacy note for friends | 2026-11-17 | accepted |
| [D-065](decisions-2026-11-17-backend-and-word-data.md) | Gloss translation prompt includes the word's context | 2026-11-17 | accepted |
| [D-064](decisions-2026-11-17-backend-and-word-data.md) | Punctuation: punctuated text from the LLM, edit list by word alignment | 2026-11-17 | accepted (only for unpunctuated tracks: D-077) |
| [D-063](decisions-2026-11-17-backend-and-word-data.md) | Words with several meanings: all meanings on the back, connection meanings marked | 2026-11-17 | accepted |
| [D-062](decisions-2026-11-17-backend-and-word-data.md) | Order of work: study plan, spikes, feature order; learning in parallel | 2026-11-17 | accepted |
| [D-061](decisions-2026-11-17-backend-and-word-data.md) | What this project is | 2026-11-17 | accepted |
| [D-060](decisions-2026-11-17-backend-and-word-data.md) | Ukrainian glosses: translated English glosses, filled at word-pack build | 2026-11-17 | accepted (updated by D-065) |
| [D-059](decisions-2026-11-17-backend-and-word-data.md) | Project management on GitHub Projects | 2026-11-17 | accepted |
| [D-058](decisions-2026-11-17-backend-and-word-data.md) | Word lookup v1: dictionary translation, Wiktextract, spaCy, Gemini; "Save" and "connection" | 2026-11-17 | accepted (updated by D-063) |
| [D-057](decisions-2026-11-17-backend-and-word-data.md) | Languages: learning, native and UI are separate; v1 scope | 2026-11-17 | accepted |
| [D-056](decisions-2026-11-17-backend-and-word-data.md) | Word lookup levels and what each shows | 2026-11-17 | accepted (full popup corrected by D-058, D-068) |
| [D-055](decisions-2026-11-17-backend-and-word-data.md) | German compounds: nothing for now | 2026-11-17 | accepted |
| [D-054](decisions-2026-11-17-backend-and-word-data.md) | Monorepo: pnpm workspaces with Turborepo; contracts published as a package | 2026-11-17 | accepted |
| [D-053](decisions-2026-11-17-backend-and-word-data.md) | Auth across the two apps and the extension | 2026-11-17 | accepted (confirmed by D-079) |
| [D-052](decisions-2026-11-17-backend-and-word-data.md) | Per-line word data and per-video counts | 2026-11-17 | accepted |
| [D-051](decisions-2026-11-17-backend-and-word-data.md) | Operations: backups, deployment, server choice, demo hosting | 2026-11-17 | accepted (demo reasoning corrected by D-068) |
| [D-050](decisions-2026-11-17-backend-and-word-data.md) | Models: LLM punctuation, spaCy `sm`, one translation model | 2026-11-17 | accepted (punctuation updated by D-064) |
| [D-049](decisions-2026-11-17-backend-and-word-data.md) | Backend stack: NestJS, BullMQ, Postgres on the VPS, Postgres search | 2026-11-17 | accepted |
| [D-048](decisions-2026-11-17-backend-and-word-data.md) | Study plan covers app and non-app technologies separately | 2026-11-17 | accepted (updated by D-061) |
| [D-047](decisions-2026-11-17-backend-and-word-data.md) | Vocabulary, connections and cards | 2026-11-17 | accepted (updated by D-063, D-094) |
| [D-046](decisions-2026-11-17-backend-and-word-data.md) | Planning comes before the roadmap | 2026-11-17 | accepted (superseded by D-062) |
| [D-045](decisions-2026-11-17-backend-and-word-data.md) | Lists are decks; one vocabulary, words in many decks | 2026-11-17 | accepted (open question answered by D-047) |
| [D-044](decisions-2026-11-17-backend-and-word-data.md) | One-shot AI explanation allowed as an exception to "no AI chat" | 2026-11-17 | accepted |
| [D-043](decisions-2026-11-17-backend-and-word-data.md) | Extension: word lookup on any website | 2026-11-17 | accepted (built later) (limits confirmed by D-069) |
| [D-042](decisions-2026-11-17-backend-and-word-data.md) | Review direction is a display choice | 2026-11-17 | accepted (corrected by D-068) |
| [D-041](decisions-2026-11-17-backend-and-word-data.md) | Word status is independent of cards and FSRS | 2026-11-17 | accepted |
| [D-040](decisions-2026-11-17-backend-and-word-data.md) | Uploads: audio processed and discarded, no media stored, files matched by fingerprint | 2026-11-17 | accepted (postponed by D-066) |
| [D-039](decisions-2026-11-16-legal-design-and-deployments.md) | Legal design final; extension in a separate private repository | 2026-11-16 | accepted |
| [D-038](decisions-2026-11-16-legal-design-and-deployments.md) | Private instance for friends plus a read-only demo; public edition deferred | 2026-11-16 | accepted (privacy note added by D-066) |
| [D-037](decisions-2026-11-16-legal-design-and-deployments.md) | Launch conditions for the public edition | 2026-11-16 | accepted (public edition deferred: D-038) |
| [D-036](decisions-2026-11-16-legal-design-and-deployments.md) | Unlawful sources: music blocked, video-ID blocklist, terms clause | 2026-11-16 | accepted (music part superseded by D-099 for the private instance) |
| [D-035](decisions-2026-11-16-legal-design-and-deployments.md) | Two-edition design confirmed; recruiter showcase; accepted risks | 2026-11-16 | accepted |
| [D-034](decisions-2026-11-16-legal-design-and-deployments.md) | Legal risk position after the 2026-11-16 review | 2026-11-16 | accepted (lawyer recommendation set aside by D-061) |
| [D-033](decisions-2026-11-16-legal-design-and-deployments.md) | Model provider terms: adults only, paid tier | 2026-11-16 | accepted |
| [D-032](decisions-2026-11-16-legal-design-and-deployments.md) | Public edition: extension capture, accounts for quota only | 2026-11-16 | accepted (public edition deferred: D-038) |
| [D-031](decisions-2026-11-16-legal-design-and-deployments.md) | Two editions | 2026-11-16 | accepted (public edition deferred: D-038) |
| [D-030](decisions-2026-11-16-legal-design-and-deployments.md) | Uploads, subtitle-file import and the Plyr/WhisperX components reopened | 2026-11-16 | accepted (resolved by D-040) |
| [D-029](decisions-2026-11-16-legal-design-and-deployments.md) | No transcript without a capture or a paste | 2026-11-16 | accepted |
| [D-028](decisions-2026-11-16-legal-design-and-deployments.md) | Adding by URL opens the embedded player and captures there | 2026-11-16 | proposed (spike passed: D-072) |
| [D-027](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Check embeddability before offering transfer | 2026-11-15 | accepted |
| [D-026](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Translate sentences, not caption cues | 2026-11-15 | accepted |
| [D-025](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Normalisation returns a verifiable edit list, never rewritten text | 2026-11-15 | accepted (mechanism updated by D-064) |
| [D-024](decisions-2026-11-15-capture-pipeline-and-word-data.md) | The browser gets the user's known word forms, not a form→lemma table | 2026-11-15 | accepted |
| [D-023](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Translation goes behind a provider interface; cost corrected | 2026-11-15 | accepted |
| [D-022](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Transfer quota is counted in characters, server-side | 2026-11-15 | accepted |
| [D-021](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Two surfaces, one source of truth: capture vs transfer | 2026-11-15 | accepted (capture-only-on-youtube.com part: see D-028) |
| [D-020](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Sentence segmentation is a precondition for parsing | 2026-11-15 | accepted |
| [D-019](decisions-2026-11-15-capture-pipeline-and-word-data.md) | spaCy `de_core_news_sm` in the worker, replacing Google Cloud Natural Language | 2026-11-15 | accepted (pending punctuation spike) |
| [D-018](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Translation by Gemini Flash-Lite, lazily per watched window | 2026-11-15 | accepted |
| [D-017](decisions-2026-11-15-capture-pipeline-and-word-data.md) | No DeepL; word meanings come from the dictionary | 2026-11-15 | accepted |
| [D-016](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Capture the source track only | 2026-11-15 | accepted |
| [D-015](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Corrected legal basis; real address; no lawyer review | 2026-11-15 | accepted |
| [D-014](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Capture method: passive copy of the player's own caption response | 2026-11-15 | accepted (confirmed by D-072) |
| [D-013](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Login as a modal on a third-party-free landing page | 2026-11-15 | accepted |
| [D-012](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Captured transcripts are processed asynchronously through a queue | 2026-11-15 | accepted |
| [D-011](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Postgres full-text search replaces Meilisearch | 2026-11-15 | accepted (D-049) (narrowed by D-067) |
| [D-010](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Word data: dictionary first, AI only where needed | 2026-11-15 | accepted |
| [D-009](decisions-2026-11-15-capture-pipeline-and-word-data.md) | YouTube captions captured by the user, stored per user on the server | 2026-11-15 | accepted |
| [D-008](decisions-2026-11-15-capture-pipeline-and-word-data.md) | Hosting and legal setup | 2026-11-15 | accepted |
| [D-007](decisions-2026-11-15-capture-pipeline-and-word-data.md) | The server never fetches from YouTube | 2026-11-15 | accepted |
| [D-006](decisions-2026-11-14-scope-stack-and-deployment.md) | Deploy to one VPS with Docker Compose | 2026-11-14 | accepted |
| [D-005](decisions-2026-11-14-scope-stack-and-deployment.md) | Word status per lemma, marked by hand, with a placement step | 2026-11-14 | accepted |
| [D-004](decisions-2026-11-14-scope-stack-and-deployment.md) | Replace SM-2 with FSRS | 2026-11-14 | accepted (updated by D-092) |
| [D-003](decisions-2026-11-14-scope-stack-and-deployment.md) | Scope: private libraries, YouTube + own uploads | 2026-11-14, updated 2026-11-15 | accepted (uploads reopened: D-030) |
| [D-002](decisions-2026-11-14-scope-stack-and-deployment.md) | YouTube captions through a browser extension | 2026-11-14 | superseded by D-009 |
| [D-001](decisions-2026-11-14-scope-stack-and-deployment.md) | Drop Jellyfin and video file storage | 2026-11-14, updated 2026-11-15 | accepted (upload parts reopened: D-030) |

## Earlier decisions (from planning chats, still in force)

| ID | Decision | Notes |
|---|---|---|
| D-E1 | Next.js App Router + API routes, Prisma, Postgres (Neon), Firebase Auth | Firebase stays; Auth0 swap rejected |
| D-E2 | Client components + TanStack Query for data pages | |
| D-E3 | Translations stored as separate `SubtitleTrack`s, one `text` per line | |
| D-E4 | Cards copy their context sentence and translation; no FK to MediaContent | Superseded by D-047: connections keep the copied sentence but are deleted with their video; words stay |
| D-E5 | Gemini-generated word profiles as the main source of word data | Superseded by D-010. Row reconstructed: D-010 cites it, the original row was missing |
| D-E6 | Meilisearch for phrase search | Superseded by D-011 |
| D-E7 | Source language auto-detected by default | |
| D-E8 | Max 50 decks per user | |
| D-E9 | Branches `feature/*` → `development` → `master`; CI must pass on PRs | |

## Superseded

| Was | Replaced by |
|---|---|
| Entity `Project` | `MediaContent` |
| Bazarr / OpenSubtitles; WhisperX + LibreTranslate on the developer's Mac | User capture (D-009), Groq for uploads, DeepL (Groq and DeepL later dropped: D-017, D-030) |
| Anthropic API, then Gemini-generated word profiles | D-010 |
| Routes `/`, `/personal`, `/decks`, `/study` | `/dashboard/*` |
| `middleware.ts`, `is_admin` cookie | `proxy.ts`, `is_admin` from DB |
| Design: Geist, sage `#7a9e87`, grid | Abandoned; full redesign later |
| Local-only deployment (DuckDNS, tunnels) | D-006 |
| YouTube text kept only in the browser (IndexedDB, browser search) | D-009, D-011 |
| Shared transcript cache across users | Rejected: would make the app a publisher |
