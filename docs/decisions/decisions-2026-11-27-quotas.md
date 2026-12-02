# Decisions 2026-11-27: quotas

## D-137 · Rank bands widen with rank; all bands start closed; word chips without a default background · 2026-12-02 · accepted
**Decision:** rank bands are 500 wide up to 4 000, 1 000 wide up to 8 000, 2 000 wide up to 16 000, then one band for 16 001+, then "Not in the frequency list" (`rankBandOf` in `@linguastream/contracts`). Every band starts closed. A word chip has a small padding and no background of its own: only a status colour in background mode gives it one; a word without a status colour is plain text.
**Why:** past 4 000 words are rare enough that bands of 500 split a video's few words into many near-empty sections; closed bands keep the tab short; a grey chip behind every known word was noise (user review).
**Supersedes** the band width in D-134 and the "open when it holds words to learn" default and chip look in D-136.

## D-136 · Words tab: collapsible rank bands of word chips grouped by uses; a word opens the subtitle popup · 2026-12-02 · accepted
**Decision:** the Words tab drops rank numbers, glosses and per-band counts. Under the coverage bar the three distinct-word counts carry a status colour dot each (the status key, learning included). Each rank band of 500 is a collapsible header with a small known / learning / unknown bar, open by default only when it holds words to learn. Inside, words are chips in their status colour, grouped by uses in the video: 10+, 3–9, 1–2. Clicking a chip opens the same word popup as a subtitle word (at the word's first use), whose Details button opens word details; back returns to the Words tab.
**Why:** the first version was a long list of tall rows with little to act on (user review of change 048). Chips fit many words per row; grouping by uses puts the words worth learning first; one popup everywhere. Design: canvas "Words tab redesign".
**Supersedes** the list layout and the "a word opens details" part of D-135.

## D-135 · Words tab: distinct-word counts under the bar; a word opens details with its uses in the video; library cards get a coverage bar · 2026-12-02 · accepted
**Decision:** the watch sidebar has Transcript and Words tabs. Words shows the known % and a known / learning / unknown bar by word uses (D-134), the number of distinct words per group under it, and the rank bands of 500 with each word's rank, status colour, gloss and count. Clicking a word opens word details at its first use in the video (`GET /api/videos/:videoId/words/:lemma/uses`); details list every use in the video, each seeking there, above the saved clips; back returns to the Words tab. Every place a word appears across the library waits for cards [10]/[11]. Library cards show a thin three-colour bar along the thumbnail with "N% known".
**Why:** the percentage says how much of the video the learner follows; distinct counts say how many words there are to learn. Opening details keeps one place for a word, and its uses in the video give the jump to context. Change 048.

## D-134 · Coverage counts word uses; known includes ignored; the watch page reuses the word pack · 2026-12-02 · accepted
**Decision:** a video's coverage is the share of its word uses (`video_lemma_counts`, weighted by count) in three groups: known (`known` and `ignored`), learning, and unknown (including lemmas without a status row). `GET /api/videos` carries `coverage: { known, learning, unknown }` per video, or `null` without lemma counts, from one query per page. The watch page computes coverage and the rank bands of 500 from the word pack with shared helpers in `@linguastream/contracts` (`coverageOf`, `rankBands`); no new endpoint.
**Why:** word uses match how much of the video the learner will follow; ignored words are names, English and fillers the learner chose to hide. The word pack already has count, rank, gloss and status for every lemma. Change 047.

## D-133 · Lemmas are corrected against the dictionary; tracks carry an analysis version · 2026-12-02 · accepted
**Decision:** after spaCy, the analyse step checks verbs/auxiliaries against dictionary verbs, and adjectives and adverbs against both adjectives and adverbs. A spaCy lemma that is an entry of that group (case-insensitive) or of any part of speech (exact spelling) is kept; otherwise a written form that maps to exactly one lemma with an entry takes it. A particle is joined to its verb only when the joined word is a dictionary verb. Nouns: spaCy's lemma stays when the dictionary lists the written form as one of its forms; otherwise a form with its own noun entry is the lemma; otherwise spaCy's lemma stays if it is an entry of any part of speech; otherwise a form of exactly one noun lemma takes it. Without an imported dictionary nothing is corrected and particles are always joined. `tracks.analysis_version` (separate from `processing_version`, which is in the capture dedupe key) records the analysis; on start the worker re-analyses older ready tracks one user's library at a time, in one transaction with the status moves, and moves a word status from A to B when every changed occurrence of A became B, A no longer appears in that user's tracks, and the user has no row for B. `pnpm --filter @linguastream/api reanalyse:dry-run` shows the changes without saving.
**Why:** spaCy `sm` left verb forms unlemmatised (`mussen`, `angefühlt`) and glued adverbs onto verbs (`vollfreuen`, `rausmüssen`), which broke statuses, lookups, placement and lemma counts (change 042 notes). D-120 turned plurals with their own entry into that word (*Tage* → "period"). The dictionary import lists form-of pages as lemmas of themselves, so only lemmas with an entry count. Checked by three dry runs on the local library: 120 lemmas changed, 2 statuses moved. Change 043.
**Supersedes** D-120.

## D-132 · The spoken-word mark has its own colour · 2026-12-02 · accepted
**Decision:** `users.preferences.spoken_word_colour` is the accent (default) or any palette swatch (D-130). The underline reads `--spoken`, which defaults to the accent and is set from the choice while the watch page is open. The Settings row for the mark has the same picker as the statuses, with "Accent (default)" above the grid.
**Why:** asked for after trying the switch (D-131). The accent stays the default, so the mark keeps reading as "active now" unless the learner picks otherwise. Change 046.

## D-131 · The spoken-word mark can be turned off · 2026-12-02 · accepted
**Decision:** `users.preferences.mark_spoken_word` (default on) controls the current-word underline (D-127, D-128) in the subtitles and the transcript; the Word colours section of Settings has a switch for it. With it off, or on a track without automatic captions, no word is marked.
**Why:** asked for after trying it; some learners find a moving mark distracting. Change 046.

## D-130 · Word colour palette: 10 colour families, 3 shades each · 2026-12-02 · accepted
**Decision:** the preset palette has 30 swatches: red, orange, yellow, lime, green, teal, violet, purple, pink and neutral, each soft, medium and vivid. The first 8 (coral, peach, butter, lime, mint, lavender, rose, stone) keep their values, so stored settings and the defaults don't change. Every swatch has a dark ink and passes 4.5:1 as a background and as text on the panel and subtitle backing (unit test); no blue near the accent. The picker is a grid in a popover (one column per family), a radio group with each swatch named.
**Why:** asked for more shades and variety after trying the first 8. Change 046.
**Widens** the palette in D-129.

## D-129 · Word colours: preset swatches, settings in a dialog and on Account, stored in preferences · 2026-12-02 · accepted
**Decision:** each word status (unknown, learning, known, ignored) has a colour from one shared preset palette (coral, rose, peach, butter, lime, mint, lavender, stone), each with a dark ink tested to 4.5:1, plus on/off and reset; the video shows the colour as a background or as text, the transcript always as text. Defaults are today's look (unknown coral and learning butter on, known mint and ignored stone off, background). Stored in `users.preferences.word_colours` (D-122) and merged with `mergePreferences` from `packages/contracts`, used by the API, the web app and the mocks. The settings live in one component shown in a Settings dialog (watch page header) and on a Settings tab of the Account page. The colours reach the page as CSS variables (`--unknown`, `--unknown-ink`, …, new `--ignored`) set while the watch page is open. Ranks: accent with a dot = worth learning, the known colour = known, grey = rare.
**Why:** presets keep words readable on any video; one component in two places stays in step; one merge function instead of three copies. The accent's blue stays out of the palette (One Voice Rule). Change 046.

## D-128 · No current-word mark on hand-made captions · 2026-12-02 · accepted
**Decision:** the current-word mark is shown only on tracks with auto-generated captions (`track.is_auto_captions`), which carry YouTube's word timings. Videos with hand-made captions show no mark. Within an auto-captioned line, words that share a start are still spread by length.
**Why:** tried on real videos: the estimate for hand-made captions works but is sometimes visibly off, and a wrong mark is worse than none.
**Supersedes** the estimate in D-127.

## D-127 · Current word from word timings, estimated where captions have none; hover translation found from the pointer · 2026-12-02 · accepted
**Decision:** lines send each word's `start_ms`. The current word is underlined in the accent in the video subtitles and in the transcript's current line. Words that share a start (hand-made captions) get times spread to the next distinct start, or the line's end, by length. Pointing at a transcript word for 300 ms shows "word · translation": your own translation (`own_translation`, now in the word pack) or else the dictionary gloss. The word under the pointer is found with the browser's caret lookup (`caretPositionFromPoint` / `caretRangeFromPoint`), not by wrapping every word in an element.
**Why:** an estimate is right most of the time and keeps the mark on every video; a span per word made the watch page's test 2.2 s → 5 s and adds ~8 000 elements to a one-hour transcript. Change 045.

## D-126 · Onboarding: server redirect, two steps, preview from the API · 2026-12-02 · accepted
**Decision:** a signed-in user whose `onboarded_at` is null is redirected to `/onboarding` from the dashboard layout and the watch page, on the server (`requireOnboarded`). Onboarding has two steps, languages then level; the design's extension step is left out. The level step's preview line and its ranks come from `GET /api/placement` (`preview`), not from the web app. The Account page links back into the same steps with `next=/account`. Below 900 px the level step's Back/Continue row is fixed to the bottom of the screen.
**Why:** the server check avoids a flash of the library; ranks from the API stay in step with the frequency list; the extension is private and connected from its own page; on a phone the choice and Continue would otherwise be eight rows apart. Change 044.

## D-125 · v1 language values: learning German; native English or Ukrainian; interface English · 2026-12-02 · accepted
**Decision:** `PATCH /api/user` accepts learning `de`, native `en` or `uk`, interface `en`; the user row gains `ui_language` (default `en`). The contract enums widen when another language gets a dictionary or interface translations.
**Why:** only German has dictionary data and the interface is English (D-057's v1 scope); accepting more would let users pick settings nothing serves. With these values learning and native can never be equal, so there is no separate check. Change 042.
**Narrows** D-057 for v1.

## D-124 · Placement by frequency band; the band's sample words are the check · 2026-12-02 · accepted
**Decision:** placement offers the seven design bands (Top 100, 101–300, 301–600, 601–1 000, 1 001–2 000, 2 001–4 000, 4 001–8 000) or "beginner" (0), each with 6 fixed sample words (no names, only words with a dictionary entry) and the share of text the band covers. Saving marks every lemma up to the band's top rank `known` with source `placement`; a word that already has a row (set by hand, saved, ignored) keeps it. Choosing a lower band later puts placement words above it back to unknown, except saved ones. The rank and the first placement time (`users.onboarded_at`) are stored on the user; existing users start not onboarded and see onboarding once. Placement never touches cards (D-041).
**Why:** clicking the last row where you know every word is quick and shows real words, so no separate ~20-word check is needed; statuses stay editable. Keeping other sources out of placement means re-placing never undoes the learner's own choices. Change 042.
**Answers** Q-05.

## D-123 · Transcript filter matches are a neutral chip, not accent or a status hue · 2026-12-02 · accepted
**Decision:** matches of the transcript filter get a light neutral background (`bg-foreground/15`, `rounded-xs`) and semibold text, in the line and in its translation; a word keeps its status colour inside the chip.
**Why:** the accent is for what is active now (the current line already uses its tint) and coral, butter and mint mean word status (DESIGN.md), so the mark needs a third, neutral voice; a background reads on both plain and current rows, where bold alone gets lost. Change 041.

## D-122 · User preferences live in a JSONB column on users, merged over defaults · 2026-12-02 · accepted
**Decision:** `users.preferences` (JSONB, default `{}`) stores the settings; reads merge the stored values over the defaults field by field, invalid values fall back to the default. `GET` and `PATCH /api/preferences` as in the existing contract; PATCH merges and returns the full preferences.
**Why:** one small object per user, read with the user; new settings (word colours, gestures, popup size) need no migration; deleting the user removes it with no extra step. A separate table or typed columns add a join or a migration per setting for no gain. Change 040.

## D-121 · Your translation belongs to a meaning, the note to the word; the card front can be pinned · 2026-12-02 · accepted
**Decision:** a saved word keeps the learner's translations per dictionary sense, each with the gloss it was written for. Wherever that sense is picked (D-119) the learner's text replaces the dictionary or Gemini gloss; "use for all meanings" writes the per-word `own_translation`, which applies where no sense translation matches. The note stays per word. Editing happens in place: in Review ("Edit card", key E, the card becomes the form) and in the watch page's word details (pencil next to the gloss), as in FluentAI and Lingopie. The card front is random from the saved places or pinned to one. The word details list the saved places; each opens its moment.
**Why:** one translation per word breaks words with several meanings ("aber": but / again), and one per connection makes the learner repeat the same fix in every sentence; a meaning-level translation is written once and stays out of the other meanings. Keeping the gloss lets a dictionary re-import that renumbers senses drop a stale translation instead of showing it on the wrong meaning. Change 039.
**Refines** D-063.

## D-120 · Nouns keep their written form as lemma when the dictionary has it as a noun · 2026-12-02 · accepted
**Decision:** after spaCy, the analyse step checks every noun token against the imported dictionary. If the written form (edge punctuation removed) has its own noun entry, it becomes the lemma; otherwise a form listed under exactly one noun lemma in `dictionary_forms` takes that lemma; otherwise spaCy's lemma stays. Without an imported dictionary nothing changes.
**Why:** spaCy reduces nominalised adjectives to the positive ("das Beste" → "Gute"), whose only Wiktionary sense is "nominalization of gut"; the learner looked up "Beste" and has an entry for it. Same pattern as the verb lexicon (D-102). Existing videos keep their old lemmas until they are processed again. Change 038.

## D-119 · Meaning in context: Gemini picks on lookup, the learner can change it · 2026-12-01 · accepted
**Decision:** when a word with several dictionary senses is looked up, one Gemini call picks the sense for this sentence and writes a one-to-four-word translation of the word as used here. The pick is cached per (user, language, lemma, sentence hash) and loads after the instant dictionary data. The learner can choose another sense in the details view; that choice replaces the pick for the sentence. Saving stores the pick on the connection, and the review card marks it. AI limits fall back to the dictionary gloss.
**Why:** the first-sense gloss is wrong for common words; picking at lookup time pays only for words the learner actually looks at, not for every word of every video; the per-user cache follows D-070; "Gemini suggests, the learner can change it" is the D-063 combination.
**Answers** Q-34. Change 038.

## D-118 · Review replaces Study; clips play only their line; undo restores the logged state · 2026-12-01 · accepted
**Decision:** the FSRS review screen takes over `/dashboard/study` (nav "Review"). The front plays the saved line through the YouTube player from its start to its end; meaning → German shows the meaning and hides the word. Grades use neutral buttons with the accent on Good, keys Space and 1–4, batches of 20. Undo calls `POST /api/review/cards/:cardId/undo`, which restores the card from its newest review log and deletes that log. The direction is remembered per browser.
**Why:** one review path instead of two schedulers; the status hues are reserved for word status (DESIGN.md), so grade buttons can't borrow them as the Studio mock did; the review log already holds the state before each grade, so undo needs no new storage. Change 037.

## D-117 · FSRS-6 via ts-fsrs on the server; the queue carries everything the card needs · 2026-12-01 · accepted
**Decision:** scheduling runs only on the API with the ts-fsrs library (FSRS-6 default parameters, retention 0.9, interval cap 10 years, fuzz on). `GET /api/review/queue` returns due cards oldest first with a random connection for the front, the meanings and gloss for the back and the next due date per rating; `POST /api/review/cards/:cardId/grade` reschedules and logs the state before. Personal parameter optimisation from the review log comes later. No SM-2 backfill: D-092 kept no data.
**Why:** a maintained implementation instead of our hand-written v4.5; one request per batch gives the review screen ([24]) everything without extra lookups; the log keeps the data an optimiser needs. Change 036.
**Updates** D-004.

## D-116 · Saving: one connection per line, known words stay known, no decks yet · 2026-12-01 · accepted
**Decision:** saving a word (`POST …/words/:i/save`) creates or reuses the vocabulary word, its single card and a connection for the line. Unknown or ignored words become learning; a known word stays known (refines D-047's "saving sets learning"). Saving from a line that already has a connection adds nothing and says so. Saved words go into the vocabulary only; adding them to decks waits for the lists card (E3) and the new deck pages.
**Why:** saving an example of a word you know shouldn't demote it; duplicate connections from one line add noise to the card back; the deck pages still read the legacy model. Change 035.

## D-115 · Word details replace the transcript in the sidebar; tabs only with data · 2026-11-27 · accepted
**Decision:** "Details" in the popup opens the full word view in the side column in place of the transcript, as in the Theme Studio. It stays open while the video plays and follows clicked subtitle words; "‹ Transcript" or × closes it. Tabs appear only when they have data: Meanings and Forms now, Phrases and Etymology later. Forms come with the lookup from `dictionary_forms` (indexed by lemma), grouped by their Wiktionary tags.
**Why:** the design puts details in the sidebar so the video stays visible; empty tabs promise data that doesn't exist yet. One request still answers the whole view (D-113). Change 034.

## D-114 · Word popup on the video; colours on the video and in the transcript; pause while reading · 2026-11-27 · accepted
**Decision:** subtitle words on the video are buttons: click opens the small popup (D-056 level 2) anchored to the word, right-click cycles the status. The popup pauses a playing video and resumes it when it closes; pressing play closes it. Unknown and learning words are coloured from the word pack (backgrounds on the video, text colour in the transcript); known and ignored words stay plain. Transcript lines stay seek buttons, so their words are coloured but not clickable. "Save word" shows disabled until card [22]. A frequency rank of 5,000 or better on a word that isn't known marks it "worth learning".
**Why:** right-click needs visible feedback, so colours ship with it; nested buttons in the transcript would break its seek behaviour; reading a popup while the line runs away defeats it (the Theme Studio shows "Paused while you read"). Change 033.

## D-113 · Word lookup by line and word position; statuses travel in the word pack · 2026-11-27 · accepted
**Decision:**
- A clicked word is looked up as `GET /api/videos/:videoId/lines/:index/words/:i`. The server reads the lemma spaCy stored for that token, so one request answers with the line and its translation, the word's grammar in this sentence, the status, the rank, the short gloss and every dictionary entry with all senses. Everything comes from Postgres; `Server-Timing` reports the time and over 200 ms is logged as a warning (numbers only).
- The line window's lines carry their words with the vocabulary lemma (`null` for punctuation, numbers and names; a particle gets its verb).
- The user's status per word comes in the word pack, so one request per video colours the subtitles.
- `PUT /api/vocabulary/status` upserts with `status_source = manual`; setting `unknown` keeps the row (a saved word keeps its connections and card).
**Why:** the position carries the sentence context that a bare lemma lacks (D-056's popup shows the word as used), and keeps the lemma rule on the server. Statuses in the pack avoid a second request per video. Keeping rows is simpler and never loses saved data. Change 032.

## D-112 · Dictionary import in Node; missing words and compounds from one Gemini batch per video; first sense as the default gloss · 2026-11-27 · accepted
**Decision:**
- The Wiktextract and FrequencyWords import is a Node script in `packages/db` (`pnpm db:import-dictionary`), ported from spike 004 with its fixes. It replaces the language's rows in one transaction, so it can be re-run after a new kaikki dump.
- Word packs (D-058) are computed on request from `video_lemma_counts`, the dictionary and two shared caches; nothing per user is stored.
- Lemmas without a dictionary entry (Q-40) get one Gemini batch per video (≤60 words a call, ≤300 per video, with an example line): a short gloss in the native language, kind of word, gender, and the parts of a compound (Q-42). Cached for everyone in `ai_word_entries` and marked `source: "ai"`.
- Native-language glosses are translated from the English short gloss in batches of 80 with word, POS and example (D-060, D-065), cached in `gloss_translations`. English speakers need no call.
- The short gloss is the first sense, cut at `;` or `(` (Q-41). Card [21] (sense in context) fixes common words like "aber"; nobody uses the app yet, so the wrong default for a few function words is acceptable until then.
- Both batches run in the `index` step within the spend cap and never fail a video; the worker fills earlier videos at start-up. The join rule (D-081) now asks the form index.
**Why:** one language and one runtime for the whole repo; a batch per video is about a cent and covers compounds without a splitter; the first sense needs no review pass and [21] replaces it anyway.
**Answers** Q-40, Q-41 (for now), Q-42; **updates** D-055 (compounds get their parts from Gemini). Change 031.

## D-111 · Lemma counts leave out names and count separable verbs once; full-text index waits for C2 · 2026-11-27 · accepted
**Decision:** `video_lemma_counts` counts every occurrence of a lemma except punctuation, symbols, numbers, `X`/`SPACE` and proper nouns; a separable verb's particle doesn't count on its own. The worker fills counts for earlier videos at start-up. The full-text index for phrase search (D-011, D-067) is built with C2, not in the processing step now.
**Why:** names would show up as unknown words in coverage; the particle already shares the verb's lemma (D-081). Nothing queries full-text search yet, and its index needs a hand-written migration best done with the query it serves. Change 030.

## D-110 · Translation reports progress per chunk and fails with a reason · 2026-11-27 · accepted
**Decision:** the translate step saves and publishes line progress after every chunk; the SSE stream's opening state includes open translations. Translation errors carry a code (`provider_unavailable`, `invalid_answer`, `spend_cap`, `internal`) that is stored, sent as a `translation_failed` event and shown with its reason and a "Translate again" action. Busy-provider errors wait 5 s before the retry. Every failed try is logged with the line range, try number and model/status, never text.
**Why:** a long translation with Gemini errors looked frozen; the only signal was a "Ready" toast with no translation. Change 029.

## D-109 · Sign-in hardening: same-origin, recent sign-in; sign-up closed in Firebase · 2026-11-27 · accepted
**Decision:** `POST/DELETE /api/auth/session` answer 403 unless the `Origin` header equals `WEB_ORIGIN` (or the request's own origin when it isn't set); a session cookie is created only for an ID token from a sign-in in the last 5 minutes, with revoked tokens refused. Who may sign up is controlled in the Firebase console (sign-up disabled, accounts added by hand), not by an allowlist in code. The API stops sending `X-Powered-By` and trusts the loopback proxy for client IPs (Caddy's address before D1).
**Why:** the review found that any Firebase account could create a user and spend the Gemini budget, and that another site could sign a browser into a different account (login CSRF). Firebase's own guidance for session cookies is the recent-sign-in check. A console setting is enough for a friends-only instance and keeps the code simple.
**Updates** security rules 7 and 9. Change 028.

## D-108 · API and worker wait for Postgres and Redis at start-up · 2026-11-27 · accepted
**Decision:** both processes check Postgres (`SELECT 1`) and Redis (`PING`) before Nest starts, retrying every 3 s and logging what's missing and how to start it; they never exit for a missing service. Failed tracks log the step and a reason without text; the library tells the user when the server can't be reached.
**Why:** starting `pnpm dev` before Docker left the API and worker dead with an unhandled error, and the library kept showing "Waiting to prepare". Change 028.

## D-107 · AI prompts live in `apps/api/src/ai/prompts`, written in English · 2026-11-27 · accepted
**Decision:** every model prompt (instruction, message builder, answer parser) is one file in `apps/api/src/ai/prompts/`, next to the Gemini client in `apps/api/src/ai/`. Instructions are in English; the learner's text is sent as data (a separate message, JSON where it helps), never spliced into the instruction. Answers that reach the user are in the user's native language.
**Why:** the prompts were spread over three modules in two languages, which made them hard to review together, and the definition prompt mixed user text into its instructions and always answered in English. The German punctuation wording from spike 002 is replaced; watch the rejected-chunk rate.
**Updates** D-064 (prompt wording). Change 028.

## D-106 · Translation: numbered lines with context; a failed translation doesn't block the video · 2026-11-27 · accepted
**Decision:**
- The `translate` step sends the track's lines in chunks of 40 numbered lines, with 3 lines before and after as context. The model reads them as continuous speech and returns exactly one translation per line (a JSON array). A wrong count is asked again once with a note, then the chunk is split in half (D-018's reliability rule).
- The translation goes into the owner's native language (`users.native_language`), skipped when it equals the track's language.
- If translation fails after its retries, or the monthly cap is reached, the translation is `failed` (`internal` / `spend_cap`) with its finished lines kept, and the video still becomes ready to watch. A later run sends only the lines that are missing.
**Why:** the watch page shows a translation under each cue, so the answer has to come back per cue; giving the model whole sentences across cues (plus context) keeps D-026's quality without a separate re-segmentation. Translation is the only paid step that can fail on an outside service, and a video is still useful without it (D-095 keeps translations separate for this reason).
**Rejected:** the whole sentence on its first cue (uneven display); splitting a sentence translation at `|` markers (more failed splits); failing the track when translation fails.
**Updates** D-026 (mapping by line number instead of by time) and D-077 point 3. Change 027.

## D-105 · Library thumbnails load like the YouTube player: freely in the private instance, after consent elsewhere · 2026-11-27 · accepted
**Decision:** library cards show YouTube's thumbnail (`i.ytimg.com`, loaded by the browser, no referrer). In the private instance they load without a prompt, the same as the watch page's player today. When the consent prompt from `legal/public-pages.md` rule 19 is built (planned for the demo, Demo queue rows 10–11), it gates thumbnails and the player together. If an image fails to load, the card falls back to the tinted placeholder from D-103. The server still never fetches anything from YouTube.
**Why:** D-103 was stricter than the plan: the consent prompt is scheduled for the demo, and the private instance already loads the YouTube player without one. Thumbnails carry the same risk the player already accepts, and they make videos much easier to recognise.
**Supersedes** D-103.

## D-104 · Signed-in pages use a top bar, not a sidebar · 2026-11-27 · accepted
**Decision:** the signed-in app shell is a sticky top bar from the Theme Studio: logo, page links (Library, Decks, Study for now; Vocabulary and Review join with B5/B6), and an account menu (initials avatar → name, email, sign out). The shadcn sidebar is gone from the layout. The watch page keeps its own full-screen layout.
**Why:** it's the layout in the design source (D-091), it leaves the full width to the video grid and the decks, and it fits a phone without a drawer. Firebase is imported only when the user signs out, so the shell adds no Firebase load to every page.
**Replaces** the sidebar navigation (`components/layout/Navbar.tsx`). Change 026.

## D-103 · Library cards show no YouTube thumbnails until the YouTube consent exists · 2026-11-27 · accepted
**Decision:** library cards use a placeholder cover (a theme tint picked from the video ID, the title's first letter) instead of `i.ytimg.com` thumbnails. Thumbnails can come back together with the one-time YouTube consent from `legal/public-pages.md` rule 19: after consent, the browser may load them; without it, the placeholder stays. The server still never fetches anything from YouTube.
**Why:** loading a thumbnail sends the user's IP address to Google just like the player does, and rule 19 allows that only after consent. Loading 24 of them on every library visit, before the user has opened any video, would go further than the player does. The placeholder keeps the grid readable at no legal cost.
**Also decided:** `GET /api/videos` pages by number (24 per page, 0-based `page`, `q` on title and channel) rather than by cursor; a private library is small and the design has a numbered pager. Change 025.

## D-102 · spaCy runs as a sidecar service · 2026-11-27 · accepted
**Decision:** spaCy (`de_core_news_sm`) runs in its own container (`services/nlp`, FastAPI): the model loads once, the worker posts sentences to `POST /analyse` and maps the tokens back onto its words. The service stores nothing and logs no text; in production it is reachable only on the internal Docker network.
**Why:** nothing to install on the development machine (it runs with `docker compose up` like Postgres and Redis), the worker's image stays Node only, and the model isn't reloaded for every video. The cost is one more container (~150–300 MB of memory, already in `cost.md`) and a small HTTP contract.
**Answers** Q-29.

## D-101 · Quota units and limits: characters per day, AI calls per day, a $10 monthly cap in micro-dollars · 2026-11-27 · accepted
**Decision:**
- **Transfers:** 165,000 characters of caption text (~3 hours of video) per user per day, reset at midnight Europe/Berlin. Counted on the server from the caption text in the json3 (D-022). A duplicate track doesn't count; a failed store gives the characters back. If Redis can't be reached, the transfer goes through (nothing is spent at transfer time) and the miss is logged.
- **AI calls:** 200 per user per day, on top of the per-minute rate limit. If Redis can't be reached, AI calls are refused (spend must always be counted).
- **Spend cap:** $10 per calendar month (UTC) for the instance. Every paid call records its cost from the provider's reported tokens (thinking included) × a price table, in micro-dollars. At the cap, paid features pause: definitions answer 503, and processing steps that cost money skip themselves (they ask `SpendLimiter.canSpend()`).
- Limits are constants with env overrides (`TRANSFER_CHARS_PER_DAY`, `AI_CALLS_PER_DAY`, `MONTHLY_SPEND_CAP_USD`). Counters live in Redis with expiry (2 days for day keys, 40 for month keys) and hold user IDs and numbers only.
**Why:** characters are what costs money and can't be faked by a claimed duration (D-022); one money unit for the cap covers every provider; a per-call count is simpler than a per-user money budget at this size.
**Answers** Q-28 (uploads stay postponed, D-066; their minutes join the cap as cost when they return).
