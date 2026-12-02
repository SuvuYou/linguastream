# 043 – Notes

## Implementation – 2026-12-02
- Checks in the Linux copy: API 54 files / 354 tests, API Postgres 12 / 71. Typecheck and lint clean. Redis worker test updated for the new start-up order, not run (no Redis).
- Migration `20261202030000_analysis_version` written by hand (Prisma's engine can't be downloaded there).
- Lemma counts are not recomputed in the re-analysis transaction: the existing start-up backfill recomputes them and the word data for each video's newest ready track right after.

## Dry runs on your library – 2026-12-02
Three rounds before the worker ran; each found a case the invented test data didn't have:
1. Form-of pages ("muss") are imported as lemmas of themselves, so forms looked ambiguous → only lemmas with an entry count. Adverbs have their own pages ("später") → adjectives and adverbs checked as one group. D-120 turned plurals with their own entry into that word (*Tage*) → spaCy's noun lemma stays when the form is listed as one of its forms.
2. spaCy lemmas that are entries of another part of speech were rewritten (*danke* → *danken*, *Sagen* → *Sage*) → such a lemma is kept.
3. 120 lemmas changed, 2 statuses moved (`herangegangen` → *herangehen*, `neunt` → *neunte*). The change-042 query afterwards no longer lists `mussen`, `vollfreuen`, `rausmüssen`, `durchmuss`, `dasein`, `angefühlt`.

## Left as is
- `Hab` (sentence-initial, tagged noun): left out (spec decision 1); still in the change-042 query.
- Dictionary gaps, not rule problems: *Lehrer* has no noun entry (only a form of *Lehrer:in*), *Tanke* only a form of *Tank* (petrol-station sense missing), *Mail* a form of *E-Mail*. A dictionary follow-up if it matters.
- Superlatives the dictionary lacks (`allerletzt`, `allerschlimm`) and compounds (Q-18).
