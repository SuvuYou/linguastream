# Vocabulary (target) ⚠ under discussion

Design: `architecture-target/vocabulary-model.md`.

| Feature | Type | Where | Status | Notes |
|---|---|---|---|---|
| Word statuses per lemma (`UserWord`) | Data | Server | ✅ | D-005; `PUT /api/vocabulary/status`, statuses in the word pack (change 032, D-113) |
| Placement on first visit (feature review #53) | UI + Data | First visit | ✅ | D-005, D-124, D-126. API change 042; level step with preview and Account → Change level, change 044 |
| Word coloring by status and frequency | UI + Data | Watch page | 🟡 | By status on the video and in the transcript (change 033, D-114); by frequency not yet |
| Rank coloured by usefulness: accent = worth learning, green = known, grey = rare | UI | Popup, details, Words tab, Vocabulary | 🟡 | D-089. Popup and details since change 046; Words tab and Vocabulary come with their cards |
| Per-video ranked word list and known-word coverage (feature review #32) | UI + Data | Watch page, Library | ✅ | Differentiator 3. Data change 047 (D-134); Words tab in the watch sidebar and the library card bar, change 048 (D-135) |
| Known-% score on the YouTube watch page | UI | Extension on youtube.com | ⬜ | Computed in the browser, approximate (D-021, D-024). Only on a video the user has opened. |
| "Mark as known?" prompt for mature cards | UI | Study | ⬜ | A suggestion only; status is independent of the schedule (D-041) |
| German compound nouns | Data | Watch page, extension | ⏳ | Nothing for v1; splitting at the bottom of the list (D-055) |
| Notebook: filters by status, source video, list, search; sort by date or frequency (feature review #38) | UI | Vocabulary | ⬜ |  |
| Saved context with the word highlighted, link to the source moment (feature review #39) | UI | Vocabulary, cards | 🟡 | "Saved from" in the word details, "Open in video" on the card back (change 039, D-121); Vocabulary rows come with the notebook |
| Edit a word: own translation, note, reset to dictionary (feature review #40) | UI | Vocabulary | 🟡 | Per meaning or for all meanings, note per word; in the word details and on the review card (change 039, D-121); the Vocabulary drawer comes with the notebook |
| Status colours: per status, light and dark variants, background or text, on/off per status (feature review #33) | UI | Settings | ✅ | Change 046, D-129, D-130: 30 preset swatches (10 families × 3 shades) per status, background or text on the video, on/off, reset; Settings dialog on the watch page and Settings tab on Account. Light variants wait for a light theme |
| Suggested words: unknown words worth learning next (feature review #34) | UI + Data | Watch page | ⬜ |  |
| Words saved from this video, translation behind an eye or hover (feature review #35) | UI | Watch page | ⬜ |  |
| Quick status change from the list (feature review #41) | UI | Vocabulary | ⬜ |  |
| Hide meanings to test yourself (feature review #42) | UI | Vocabulary | ⬜ |  |
| Bulk actions: set status, add to list, export, delete (feature review #43) | UI | Vocabulary | ⬜ |  |
| Better colour picker (feature review #36) | UI | Settings | ⬜ |  |
| Colour by part of speech (feature review #37) | UI | Watch page | ⬜ |  |
| Filter by grammar: part of speech, gender, tense, number, person (feature review #45) | UI | Vocabulary | ⬜ |  |
| Ready-made word lists from an open source (feature review #47) | Data | Vocabulary | ⏳ | Bottom of the list (guardrail 9) |
