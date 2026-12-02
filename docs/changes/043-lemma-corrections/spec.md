# 043 – Correct spaCy lemmas with the dictionary
Status: done
Roadmap step: C1, before C3 coverage (Trello Essential card [4a]; found in change 042, notes)

## Problem
Lemmas come from spaCy (`de_core_news_sm`, `services/nlp`). `processing/analyse/analyse.ts` checks only nouns against the dictionary (`preferWrittenNouns`) and glues a particle onto its verb whenever spaCy marks it `svp`, without checking the result. On the local library (query in change 042, notes):
- **Wrong lemma, not corrected** – verbs, adjectives and adverbs keep spaCy's guess: `mussen` for *muss* (a top-100 word), and participles and *zu*-infinitives left unlemmatised (`angefühlt`, `eingeblenden`, `einzugießen`, `freizuschalen`, `herangegangen`), though the dictionary maps each form to one lemma.
- **Wrong separable verb** – adverbs spaCy calls particles get glued on: `vollfreuen` (6 uses), `rausmüssen` (6), `durchmuss` (4), `dasein` (2), `zutiefsthassen`, `einhab's`.
- **Sentence-initial verb tagged as noun** – `Hab` for *Hab ich…*; the noun check keeps it because "Hab" is a Wiktionary noun.

Wrong lemmas break word status, lookups, lemma counts, placement (change 042) and coverage (card [5]).

## Goal
- Verbs, adjectives and adverbs (`VERB`, `AUX`, `ADJ`, `ADV`): when spaCy's lemma is not a dictionary headword of that part of speech and the word form maps to exactly one lemma of that part of speech in `dictionary_forms`, use that lemma. Same rule as nouns today.
- Separable verbs: the forms are corrected first; a particle is joined only when particle + verb lemma is a dictionary verb. Otherwise both words keep their own lemmas.
- Tracks record the analysis version they were made with. When the version is raised, the worker re-analyses older ready tracks in the background (analysis, lemma arrays, lemma counts; line text and translations unchanged). This change raises it to 2.
- Re-analysis moves a word status to the corrected lemma: when an occurrence's lemma changes from A to B, the user's `vocabulary_words` row for A becomes B (status, saved state, connections and card come along, they hang off the row), unless the user already has a row for B, in which case A stays as it is. A split join (`vollfreuen` → *voll* + *freuen*) moves to the verb's lemma. A lemma that maps to different new lemmas in different places is left alone.
- On the local library the query from change 042 returns none of the rows listed above except those the dictionary can't settle.

## Out of scope
- A larger spaCy model.
- Compounds missing from the dictionary (Q-18).
- Contractions (`hab's`, `für's`, `wär`): the dictionary lists them as their own headwords.

## Acceptance criteria
- [x] Unit tests in `analyse.test.ts` for each case above, with a fake dictionary.
- [x] Repository test (Postgres) for the part-of-speech form lookup.
- [x] Re-analysing a track keeps its lines, text and translations and replaces words, lemma arrays and lemma counts; the worker picks up tracks of an older analysis version.
- [x] Repository tests (Postgres) for moving statuses: moved, target already exists, split join, ambiguous mapping, other users untouched.
- [x] On your machine: let the worker re-analyse the library; the query from change 042 no longer lists `mussen`, `vollfreuen`, `rausmüssen`, `durchmuss`, `dasein`, `angefühlt`.
- [x] Docs: processing in `features/target/` and `architecture-target/`, a decision, the Essential queue.

## Decisions (answered 2026-12-02, recorded in `decisions/` when the change is done)
1. **`Hab`** (sentence-initial verb tagged as noun): left out; one word, and a rule risks real nouns like *Essen*.
2. **Existing tracks:** re-analysed automatically by analysis version, so later lemma fixes reuse it.
3. **Statuses under a wrong lemma:** moved to the corrected lemma when that lemma has no row yet.
4. **Found in the dry run (answered 2026-12-02):**
   - Form-of pages ("muss") list themselves as a lemma, which made forms look ambiguous. Form lookups now count only lemmas that have an entry.
   - Adjectives and adverbs are checked as one group, so an adverbial adjective keeps its lemma (*spät*, not *später*).
   - Nouns: spaCy's lemma stays when the dictionary lists the written form as one of its forms (*Tage* stays *Tag*, *Freunde* stays *Freund*); otherwise the D-120 rule applies. Supersedes D-120.
   - Second dry run: a spaCy lemma that is itself an entry of any part of speech, spelled exactly, is kept (*danke* stays, not *danken*; *Sagen* keeps *sagen*, not *Sage*). For nouns this comes after the own-entry check, so *das Essen* still becomes *Essen*.
