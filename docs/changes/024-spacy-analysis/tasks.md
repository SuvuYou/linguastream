# 024 – Tasks

- [x] 1. `services/nlp`: FastAPI + spaCy 3.8 + `de_core_news_sm` 3.8.0, `POST /analyse`, `GET /health`, pytest, Dockerfile (non-root, health check, no access log); `nlp` in `compose.yaml` on port 8100; `NLP_URL` in `.env.example`.
- [x] 2. Worker: `nlpAnalyser` (batches of 200 sentences, 60 s timeout, response checked with Zod; any failure is retryable).
- [x] 3. `analyse` step: sentences from the line words, tokens mapped to words by offset, separable verbs joined, `lines.lemmas` written (`UPDATE … FROM unnest(…)`).
- [x] 4. Tests: TypeScript (mapping, separable verbs, lemmas, client), Postgres (repository), Python (service). Smoke run: service + worker on a test track.
- [x] 5. D-102 (answers Q-29); docs.
- [x] 6. On the dev machine: `docker compose up -d --build`, `NLP_URL=http://localhost:8100` in `.env`, the checks, and the service's tests (`docker compose build --build-arg DEV=true nlp && docker compose run --rm nlp python -m pytest -q`); send a video and look at `lines.lemmas`.

## Notes
- The Docker image couldn't be built here (no Docker daemon); the service and its tests ran directly with Python 3.13.
- spaCy's small model tags contractions like "Gibt's" as `X` (no lemma); such words get no lemma in `lines.lemmas`. A larger model or a rule for `-'s` would help later.
- Python isn't part of `turbo` (`pnpm test` doesn't run pytest); the service's tests run in its container.
