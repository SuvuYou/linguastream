# 3. Essential

What makes friends keep using it, and the differentiators. Roadmap steps C1–C4. The Card column is the card number on the Trello board LinguaStream Essential.

| Card | Feature | Target file | Status | Why here / depends on |
|---|---|---|---|---|
| [1] | Placement on first visit (#53) | [vocabulary](../../features/target/vocabulary.md) | ✅ | Without it every word starts unknown. Changes 042 and 044 (D-124, D-126) |
| [2] | Onboarding: learning, native (and UI) language in one step (#54) | [account](../../features/target/account.md) | ✅ | With placement. Change 044 (D-126) |
| [3] | Word coloring by status and frequency | [vocabulary](../../features/target/vocabulary.md) | ✅ | Status colours change 033, placement 042/044, settings and rank colours 046 |
| [3] | Transcript: words coloured by status, current word highlighted, translation on hover (#16) | [watching](../../features/target/watching.md) | ✅ | Must. Change 045 (D-127) |
| [4] | Status colours: per status, light and dark, background or text (#33) | [vocabulary](../../features/target/vocabulary.md) | ✅ | Basic settings for the colouring. Change 046 (D-129) |
| [4] | Rank coloured by usefulness (D-089) | [vocabulary](../../features/target/vocabulary.md) | ✅ | With the colouring. Popup and details, change 046 |
| [4a] | Correct spaCy lemmas with the dictionary; re-analyse existing tracks | [processing](../../features/target/processing.md) | ✅ | Change 043, D-133 |
| [5] [6] | Per-video ranked word list and known-word coverage (#32) | [vocabulary](../../features/target/vocabulary.md) | ✅ | Differentiator 3. Changes 047 (D-134) and 048 (D-135) |
| [7] | Postgres full-text search, per user | [search](../../features/target/search.md) | ⬜ | Differentiator 1; lemma arrays for words (D-067) |
| [8] | Phrase search overlay (Cmd/Ctrl+K) with clip player (#58) | [search](../../features/target/search.md) | 🟡 | Rebuilt on Postgres |
| [9] | Create a card from any search clip (#58) | [search](../../features/target/search.md) | ⬜ | Turns search into vocabulary |
| [10] [11] | Connections: every moment a saved word appears in your library (#59) | [search](../../features/target/search.md) | ⬜ | Differentiator 2 |
| [12] [13] | Notebook: filters and sort (#38) | [vocabulary](../../features/target/vocabulary.md) | ⬜ | Must; the notebook gets long fast |
| [14] [15] | "Mark as known?" prompt for mature cards | [vocabulary](../../features/target/vocabulary.md) | ⬜ | Keeps statuses current (D-041) |
| [16] | Playback modes: normal / pause after each line / repeat each line (#3) | [watching](../../features/target/watching.md) | ⬜ | Must |
| [17] | Add YouTube video by URL | [capture](../../features/target/capture.md) | 🟡 | Capture inside our embed (D-028); confirm F-01 first |
| [18] | "Paste transcript" fallback | [capture](../../features/target/capture.md) | ⬜ | For videos where capture fails (D-014) |
| [19] | Add-video dialog (link or pasted transcript), failed-video retry | [capture](../../features/target/capture.md) | 🟡 | Retry on library cards since change 025; the dialog comes with [17] and [18] |
| [20] | Known-% score on the YouTube watch page | [vocabulary](../../features/target/vocabulary.md) | ⬜ | Differentiator 3 in the extension (D-024) |
