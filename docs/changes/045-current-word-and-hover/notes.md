# 045 – Notes

## Implementation – 2026-12-02
- Checks in the Linux copy: contracts 61 tests, API 52 files / 329 tests, API Postgres (vocabulary, videos, dictionary) 33, web 86 / 533 with coverage ≈89.7 % lines; CI typecheck and lint clean (old type errors in `SubtitleOverlay.test.tsx` and `CardAccordionItem.test.tsx`, 4 old lint warnings in `store.ts`, untouched).
- First version wrapped every transcript word in a span for the hover; the watch page's popup test went 2.2 s → 5 s (at the timeout). Replaced by the caret lookup (D-127); the test is back at 2.2 s.
- Tests in `WatchScreen.test.tsx` looked lines up with `getByText(sentence)`, which needs the text in one element; they now use a `lineText()` matcher (element with `lang`, whole text).
- Looked at the watch page with mocks in Chromium: underline under the current word in the subtitle and the transcript, tip above "Hafen" with the mock's own translation. Screenshots in `_to_delete/screenshots-045/`.
- Fixed in passing (from change 044): `requireOnboarded()` imported `getCurrentUser`, which sets up Firebase admin at import, so with the `user` group mocked and no admin credentials the dashboard and watch pages crashed. It now returns early when the user is mocked (like the sign-in proxy) and imports the session code only when needed.
- Editing a word now also refreshes the word pack, so the hover shows a changed translation.

## Change after your check – 2026-12-02
- Hand-made captions: the estimated mark worked but was sometimes slightly off. The mark is now shown only for auto-captioned tracks (`wordTimed` from `track.is_auto_captions`, in the subtitles and the transcript); D-128 supersedes the estimate in D-127. Equal starts inside an auto-captioned line are still spread by length.
- Tests: hand-made captions mark nothing in the subtitles or the transcript; watch folder 53 tests pass; CI typecheck clean.

## Check on your machine – 2026-12-02
- Auto-captioned video: the mark follows the speech. Hand-made captions: no mark. Hover translation works.
