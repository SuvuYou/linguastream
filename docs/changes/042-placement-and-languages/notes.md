# 042 – Notes

## Lemma spelling check (plan, risks) – 2026-12-02
Query on the local database: lemmas in `video_lemma_counts` with no row in `lemma_frequencies`. The most used miss has 8 uses, so almost all words in the library match; placement works as planned.

The misses, by kind:
- Compounds not in the frequency list (Weisheitszähne, Praktikumsplatz, Kieferorthopäde …): outside every band anyway (Q-18).
- English words in German speech (actually, basically, stuck, easy, Legit, Banger) and slang/fillers (Okay, Nee, Ah, bissch, eur): expected.
- **spaCy lemma errors – unrelated to this change, a processing bug:**
  - `mussen` for forms of *müssen* (umlaut lost). A top-100 word: after placement, "muss/musst" still reads unknown.
  - `Hab` for sentence-initial *hab* (taken as a noun instead of *haben*).
  - `nachMacht`: the separable-verb join glued the particle onto a capitalised verb lemma instead of *nachmachen*.
  These already affect statuses, lookups and lemma counts. Possible fix in `processing/analyse/analyse.ts`, next to the existing noun correction: when spaCy's lemma for a verb or adjective is not a dictionary headword and the form maps to exactly one lemma of that part of speech, use it; lowercase the verb lemma before joining a particle. Existing videos need reprocessing. Not fixed here (CLAUDE.md: note unrelated problems).

## Implementation – 2026-12-02
- Checks run in a Linux copy of the repo (your Windows `node_modules` don't load there): contracts 15 files / 61 tests, API 52 / 329, API Postgres 12 / 62 (throwaway Postgres 17, migrations applied in order), `packages/db` 4 / 34, web 75 / 489 with coverage ≈88 % lines. Lint and typecheck clean; the 4 lint warnings in `lib/initializations/store.ts` were already there. Redis tests not run (no Redis; untouched).
- The migration `20261202020000_placement_and_languages` was written by hand (Prisma's engine can't be downloaded there). `pnpm db:migrate` will report it if Prisma would have written something different.
- Placing at 8 000: 1 092 ms on the test VM (seeding there is equally slow). The test allows 3 s and logs the time; the 1 s target is measured on your machine with the imported dictionary.
- Dropped the planned "learning ≠ native" check: with v1 values (`de` vs `en`/`uk`) it can't fail (D-125).
- `GET /api/placement` caches bands per language in the API process; a dictionary re-import shows new samples after an API restart.
- Coverage is the share of the frequency list's counts (forms that map to a dictionary lemma), not of all tokens, so it reads a little high.

## Check on your machine – 2026-12-02
- `pnpm db:migrate`, `pnpm lint && pnpm typecheck && pnpm test`: pass.
- `PUT /api/placement` 1 000 → `known_from_placement: 954` in 265 ms; 46 of the top 1 000 already had a status of their own and were left alone (D-124). 8 000 → 1.03 s server time; back to 1 000 → 0.21 s, 954 again. Common words show as known on the watch page.
- The 1 s target is missed by ~30 ms at 8 000 (8 `createMany` batches). Accepted rather than switch to a raw `INSERT … SELECT`, which would need ids made in the database.
