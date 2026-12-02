# 020 – Tasks

- [x] 1. Stage mapping and failure texts (`lib/processing/stages.ts`), with tests.
- [x] 2. `openProcessingEvents` (EventSource, contract-validated) and `useProcessingToasts` (state per track, 8 s hide, retry).
- [x] 3. `ProcessingToast` / `ProcessingToasts`, mounted in the dashboard layout and on the watch page.
- [x] 4. MSW group `processing` (SSE with `sse()` from MSW, retry route); fixtures with tests.
- [x] 5. Tests with a fake `EventSource` in `vitest.setup.ts` (jsdom has none).
- [x] 6. Screenshots at 1440 and 390 on the watch page.
- [x] 7. `pnpm lint && pnpm typecheck && pnpm test`; by hand with `NEXT_PUBLIC_API_MOCKS=watch,user,preferences,processing`, then against the real API.

## Notes
- Fixed on the way:
  - `startMocking` ran twice under React Strict Mode; the second `worker.start` threw ("Failed to replace a global value at WebSocket") and sometimes broke the mocked EventSource. It now starts once.
  - At 390 px the captions button from change 018 wrapped to a second row of the control bar. Below 600 px the control bar now shows only the current time; the length is already in the header.
- `EventSource` is used directly rather than through `apiRequest`, which only covers JSON requests; the events are still validated against the contract.
