# 048 – Plan

## Approach
- Contracts: `getWordUsesRoute` (`WordUse`: line index, word position, start time, line text, marks), `knownPercent`; `coverageOf` / `rankBands` take read-only arrays.
- API: `WordLookupRepository.linesWithLemma` (newest ready track, `lemmas` has the lemma, owner only), `WordLookupService.uses` (counted uses; the particle goes into the marks), controller route.
- Web: `SidebarTabs`, `WordsPanel`, `UsesInVideo` in word details; `useWordPack`, `useWordUses`, `useFetchWordUses`; `useWordPopup.openDetails` and a back label; `TranscriptPanel` takes the tabs; `VideoCard` coverage bar. Mocks for the uses route.

## Schema changes
None.

## API changes
`GET /api/videos/:videoId/words/:lemma/uses` → `{ lemma, uses[] }`; 404 for a video that isn't the user's.

## Tests
Contracts; API service, integration and Postgres; web `WordsPanel.test.tsx`, `WatchScreen.test.tsx` (tab, open, uses, seek, back), `LibraryScreen.test.tsx` (card label).
