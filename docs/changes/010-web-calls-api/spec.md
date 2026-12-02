# 010 – Point the web app's data calls at the NestJS API
Status: done
Roadmap step: B0 (Trello Core card [0c])

## Problem
The API is ready (auth 008, request hardening 009) but serves nothing: the web app still answers its own data calls in Next.js route handlers. Five remain in `apps/web/app/api/`:

| Route | What it does | Caller |
|---|---|---|
| `POST/DELETE /api/auth/session` | creates / clears the session cookie, upserts the user | sign-in page, sign-out button |
| `GET /api/user` | current user (contract `getCurrentUserRoute`) | `useUser` (`apiRequest`) |
| `GET /api/definition` | Gemini definition + translation of a word in context; no rate limit, no input limits, returns Gemini's error text to the browser | `useWordDefinition` (raw `fetch`) |
| `GET /api/search` | placeholder: always an empty page until C2 | `useSearch` (raw `fetch`) |
| `GET /api/watch/:id/stream` | placeholder: always 404 until uploads return (D-066) | `useStreamUrl` (raw `fetch`) |

Many older hooks still call routes removed in Foundation (`/api/decks`, `/api/cards`, `/api/study/*`, …). They fail today and are replaced by Core screens; not touched here.

## Goal
- `GET /api/user` and `GET /api/definition` are served by NestJS, behind the guard, validated against contracts; `/definition` gets `@RateLimit()`.
- The web client calls them through `apiRequest` with the shared contracts.
- Locally, Next.js forwards `/api/*` to the API (`rewrites`), except routes Next.js still has itself, the same split Caddy does in production (D-053). The cookie and `Origin` pass through unchanged.
- The mocked signed-in user is no longer needed for local work: the real one works end to end.

## Design
- **API paths:** `app.setGlobalPrefix("api")`, so NestJS serves `/api/...` exactly as Caddy will send it. `/health` becomes `/api/health`.
- **`UsersModule`:** `GET /api/user` → `getCurrentUserRoute`; query in `UsersRepository` (extends the 008 one).
- **`DefinitionModule`:** `GET /api/definition`; new contract `getWordDefinitionRoute` with query `{ word ≤ 100, lang ≤ 10, context ≤ 1000 }` and response `{ definition, translation, context_sentence }`. Gemini's answer is parsed against the response schema (bad output → 502 `ApiError`). The Gemini caller moves to `apps/api` (same models and fallback), logs only model name and status, never the prompt or the error body (transcript text, CLAUDE.md). `GEMINI_API_KEY` moves to `apps/api/.env`. `@RateLimit()` (20/min).
- **Web:** `next.config.ts` `rewrites` → `${API_URL}/api/:path*` (`API_URL`, default `http://localhost:3001`). `useWordDefinition` switches to `apiRequest`. Next route handlers for `user` and `definition` are deleted with their tests; the Gemini code and `@google/generative-ai` leave `apps/web`. MSW: a `definition` handler group with an invented fixture.
- **Stays in Next.js:** `/api/auth/session` (the cookie, D-053), and see decision 2.

## Out of scope
- New lookup features (B5 replaces `/definition` with the dictionary, sense picking and caching: cards [18], [21]).
- The dead hooks for removed routes.
- Who may create a user (the sign-up gap from 008).
- Caddy and deployment (D1).

## Acceptance criteria
- [ ] `pnpm dev` runs both apps; signed in for real, `/api/user` and the word definition panel work through the API.
- [ ] API tests: `/api/user` (200 with contract shape, 401 without auth); `/api/definition` (valid → contract shape; over-long input → 400; Gemini failure → 502 `ApiError` without Gemini's text; bad Gemini JSON → 502; 21st call in a minute → 429); Gemini always faked.
- [ ] Web tests: `useWordDefinition` through `apiRequest`; the MSW handler matches the contract.
- [ ] No Next.js route handler left for `user` or `definition`; nothing in `apps/web` imports the Gemini SDK.
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass (StudyCard failures are pre-existing).
- [ ] Docs: features (platform, word-lookup legacy), architecture legacy, codebase guide (commands, layout: `/api/health`, `API_URL`, `GEMINI_API_KEY`), `CLAUDE.md` code rule on `/api/search` and the stream route if decision 2 changes it.

## Decisions
1. NestJS serves everything under `/api` (global prefix); `/health` → `/api/health`. No version in the URL: the web app ships with the API, and the extension is covered by the minimum-version check (card [4]). Nest can add URI versions later with existing paths kept version-neutral.
2. `/api/search` and `/api/watch/:id/stream` stay in Next.js until C2 and uploads replace them.
3. Keep `@google/generative-ai` for now; switching to `@google/genai` belongs with card [21].
