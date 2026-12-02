# 034 – Full word view in the sidebar
Status: done
Roadmap step: B5 (Trello Core card [20]; #19, #20, #21, #23, #25, D-056, D-058; D-115)

## Goal
- **Opens from the popup** ("Details") and replaces the transcript in the side column (Theme Studio "Word details"). "‹ Transcript" and × close it; closing resumes a video the popup paused. While it's open, clicking another subtitle word shows that word in the view (no popup); pressing play keeps the view open.
- **Header:** lemma (30 px), frequency rank chip, grammar badges (part of speech, gender, plural, flags such as separable or "perfect with sein", and "here: …" from spaCy's morphology of the clicked word), status picker.
- **Tabs, only when they have data:** Meanings (every dictionary entry for the lemma, numbered senses with tags and example + English; AI entry with parts when there's no dictionary entry) and Forms (the lemma's forms grouped by their tags). Phrases and Etymology wait for their data.
- **Footer:** "Save word · coming soon" until card [22].
- **Backend:** the lookup returns `forms` (form, POS, tags; repeats dropped, at most 300) from `dictionary_forms`, with a new index on (language, lemma).
- The selected word's other part in the line (a separable verb's particle) is marked too.

## Out of scope
Sense in context ([21]), saving ([22]), "N other places", usage tips, pronunciation, phrases, etymology.

## Acceptance criteria
- [x] Contracts, repository (Postgres), service and route tests for `forms`; grammar helpers and the watch screen tested.
- [x] Checked rendered at 1440 px and 390 px with mocks.
- [x] On your machine: `pnpm db:migrate`, then open Details on a real word; Forms shows its table.
