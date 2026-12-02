# 047 – Plan

## Approach
- `packages/contracts/src/coverage.ts`: `Coverage`, `coverageGroup`, `coverageOf`, `rankBands`, `RANK_BAND_SIZE`. `LibraryVideo.coverage: Coverage | null`.
- `apps/api/src/videos/videos.sql.ts`: one grouped query over the page's video ids (word uses per status, `user_id` scoped); `VideosRepository.listVideos` folds it into the three groups.
- Mocks: library fixtures carry coverage (`null` for videos without a ready track).

## Schema changes
None.

## API changes
`GET /api/videos`: each item gains `coverage`.

## Tests
Contracts (`coverage.test.ts`, `library.test.ts`), API Postgres (`videos.repository.db.test.ts`), API integration (`videos.integration.test.ts`).
