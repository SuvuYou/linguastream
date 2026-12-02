# 025 – Tasks

- [x] 1. Contract `listVideosRoute`, `LibraryVideo`, `LibraryPage`, `LIBRARY_PAGE_SIZE` (24), `LIBRARY_SEARCH_MAX` (100) in `packages/contracts/src/library.ts`; tests.
- [x] 2. API: `GET /api/videos` in `VideosController`, `VideosRepository.listVideos` (count + page in one transaction, newest first, `contains` with `mode: insensitive` on title and channel, unknown error codes reported as `internal`); controller and Postgres tests.
- [x] 3. Web: `lib/api/processing-events.ts` shares one `EventSource` between subscribers (toasts and library) and closes it after the last one leaves; test.
- [x] 4. Web: `lib/library/card-state.ts` (track or live event → waiting / preparing / failed / ready), `lib/library/format.ts` ("added yesterday", cover tint); `hooks/useLibrary.ts` (query, live events, retry); `components/features/library/{LibraryScreen,LibrarySearch,VideoCard}.tsx`; `/dashboard/personal` renders `LibraryScreen`.
- [x] 5. Mocks: `mocks/fixtures/library.ts` (the watch fixtures plus 25 invented videos), `mocks/handlers/library.ts`, group `library`.
- [x] 6. Tests (card state, format, screen, fixtures); screenshots at 1440 and 390.
- [x] 7. Docs and D-103.
- [x] 7a. Thumbnails back (D-105), placeholder as fallback; the toast's Retry button at 13 px; Core queue rows 13 and 14 ticked.
- [ ] 8. On your machine: `pnpm lint && pnpm typecheck && pnpm test && pnpm test:integration`; open the library with real data.
- [ ] 9. Delete the legacy library code (now unused):
  - `apps/web/components/pages/PersonalLibraryPage.tsx` and `.test.tsx`
  - `apps/web/components/features/personal-library/` (whole folder)
  - `apps/web/components/features/library/LibrarySkeleton.tsx`
  - `apps/web/hooks/usePersonalLibrary.ts`, `useJobPolling.ts`, `useDeletePersonalMedia.ts` (and their tests, if any)

## Notes
- `app/reset.css` sits outside a CSS layer, so its `font: inherit` on buttons and inputs beats Tailwind's text-size utilities. The new buttons, the search field and the toast's "Retry" button take their size from a wrapper instead. Moving `reset.css` into a layer would fix it everywhere, but could change older pages; not done.
- After deleting the legacy files, `PERSONAL_LIBRARY_PARAMS_SCHEMA` in `helpers/params-schema.ts` and the legacy web API routes behind the old hooks may be unused too; check before removing.
