# 027 – Translate lines with neighbouring context
Status: done
Roadmap step: B2 (Trello Core card [10]; D-018, D-023, D-026, D-050, D-077, D-095, D-101)

## Problem
The `translate` step is a no-op: a ready track has no `track_translations` row, so the watch page's translation line is always empty.

## Goal
- **`translate` step in the worker**, after `analyse`:
  - Target language: the owner's `users.native_language`. Skipped when it equals the video's language.
  - Creates (or reuses) the `track_translations` row for that language (D-095) and fills `line_translations`.
  - **Numbered lines with context:** the track's normalised lines are sent in chunks of 40 numbered lines, with the 3 lines before and after as context (marked "don't translate"). The model reads the lines as continuous speech, so a sentence spread over several cues is translated as a sentence (D-026, D-077), and returns exactly one translation per numbered line as a JSON array. Count and shape are checked; a chunk with the wrong answer is asked again once with a note, then split in half and retried (D-018).
  - Up to 3 chunks run at once. Lines that already have a translation are skipped, so a later retry only sends what's missing.
  - **Provider interface** (D-023): `Translator` (request with lines, context and languages → translations plus the call's cost); the Gemini implementation is the only one (D-050). JSON output, temperature 0. The Gemini client falls back from flash-lite to flash on a retryable error, as for definitions.
  - **Cost per video:** one log line per translation run with the track ID, the language, its status, lines, chunks, model calls and cost in dollars (from the provider's token counts, thinking included, D-101). No text.
- **Failure doesn't block watching** (D-095): if a chunk still fails after its retries, or the monthly spend cap is reached, the translation is marked `failed` (`error_code` `internal` or `spend_cap`) with the lines done so far kept, and the track still becomes `ready`. The watch page shows translations only for a `ready` translation (unchanged).

## Out of scope
- A "Translate again" / "Translate into <language>" action for a failed or missing translation (D-095's button). Follow-up card.
- A fallback provider or engine picker (D-050).
- Per-word translations and meanings (word lookup, B3/B5).

## Acceptance criteria
- [x] Prompt building, answer parsing, chunking with context, retry-then-split, skip of translated lines, cap handling: unit tests with a fake translator.
- [x] Repository on Postgres: translation row per language, upsert of line translations, status and progress.
- [ ] By hand: a sent video ends `ready` with a `ready` Ukrainian translation, shown under each line on the watch page; the log shows the cost.
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration` pass.
- [x] Docs: target processing, capture flow, architecture overview, cost, D-106.

## Decisions
1. Numbered lines with neighbouring context, one translation per line (D-106).
2. A failed or capped translation leaves the video watchable (D-106, following D-095).
3. Target language is the owner's native language.
