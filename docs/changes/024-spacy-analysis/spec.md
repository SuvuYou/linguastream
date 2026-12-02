# 024 – Linguistic analysis with spaCy (sidecar service)
Status: done
Roadmap step: B2 (Trello Core card [9]; D-019, D-050, D-052, D-081; answers Q-29)

## Problem
After normalisation (023) each line has its normalised text and words with start times and sentence ends, but no lemmas, parts of speech or grammar. Word lookup, coverage, cards, search and the grammar view all need them.

## Goal
- **`services/nlp`:** a small Python service (FastAPI, spaCy 3.8, `de_core_news_sm`) in its own container in `compose.yaml`. The model loads once at start. `POST /analyse` takes a list of sentences (plain text) and returns spaCy's tokens per sentence: character offset, text, lemma, POS, tag, morphology, dependency label, head (token index in the sentence). `GET /health`. No storage, no logs of the text; reachable only from the worker (internal network in production; a local port in development).
- **`analyse` step in the worker**, after `normalise`:
  - Rebuilds the track's sentences from the line words (`sentence_end`), sends them in batches.
  - Maps spaCy's tokens back onto our words by character offset (a word like `nicht,` or `gibt's` can hold several tokens; the first non-punctuation token is the word's main token).
  - Each word in `lines.words` gains `lemma`, `pos`, `tag`, `morph`, `dep`, `head` (the head word's `i`).
  - **Separable verbs** (`svp`, D-081): the particle is joined to its verb: "fange … an" → both words get the lemma `anfangen`; the particle records `particle_of`.
  - `lines.lemmas` gets the line's distinct lemmas (no punctuation, symbols or numbers).
  - The service being down is a retryable failure (3 attempts, then `failed`; the user can retry).

## Out of scope
Lemma counts and the search index ([11]), word lookup ([18]), a larger model or the transformer model (D-050), analysing single sentences on demand.

## Acceptance criteria
- [x] Python service with tests (pytest) and a Dockerfile; `docker compose up` starts it with a health check.
- [x] Token-to-word mapping, separable verbs and lemma lists tested in TypeScript; repository tested on Postgres.
- [x] By hand: a sent video ends with `lines.words` holding lemmas and `lines.lemmas` filled.
- [x] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass; the service's tests pass.
- [x] Docs: target processing, capture flow, architecture overview, cost (memory), D-102 (answers Q-29).

## Decisions
1. spaCy runs as a separate service (sidecar), not as a script per job.
