# 018 – Tasks

- [x] 1. Contracts `getPreferencesRoute`, `updatePreferencesRoute` (`packages/contracts/src/preferences.ts`) with tests.
- [x] 2. `mockRoute` validates the request body against the contract (400 if invalid) and hands it to fixture functions; MSW group `preferences` keeps the state in memory.
- [x] 3. `usePreferences` / `useUpdatePreferences`: defaults while loading or on error, optimistic update, rollback with a toast.
- [x] 4. Captions button and Subtitle visibility panel (Radix Popover + RadioGroup, floating glass); video and transcript follow the setting; blur reveals on hover and focus; "Hidden" placeholder when both tracks are hidden.
- [x] 5. Tests; screenshot at 1440 with the panel open.
- [x] 6. `pnpm lint && pnpm typecheck && pnpm test` and a check by hand with `NEXT_PUBLIC_API_MOCKS=watch,user,preferences`.
- [x] 7. Backend: Trello card [31] for the preferences table and route (account deletion, data-model docs).

## Notes
- The watch page mounts its own `Sonner` toaster; there is no app-wide one yet.
- Blurred subtitles on the video are focusable (tab stop) so keyboard users can reveal them.
