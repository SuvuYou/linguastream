# 033 – Word popup, right-click status and word colours
Status: done
Roadmap step: B5 frontend (Trello Core card [19]; #18, #22, D-056, D-058, D-089; D-114)

## Problem
The watch page shows lines as plain text: no word can be clicked, and nothing shows which words the learner knows. The backend for lookups and statuses exists since change 032.

## Goal
- **Word colours** from the word pack (statuses): on the video, unknown and learning words get their status background with dark ink; known and ignored words stay plain. In the transcript, unknown and learning words get the status as text colour. Names, numbers and punctuation are never coloured (no lemma).
- **Popup on click** (subtitle words on the video): anchored above the word, Theme Studio "Reading" recipe (glass graphite, hairline, float shadow). Lemma, part of speech, frequency rank (accent "worth learning" chip when rank ≤ 5,000 and not known), close; short gloss (with an "AI" pill and the compound's parts for AI-made entries); status picker (Unknown / Learning / Known / Ignore); "Save word · coming soon", disabled until card [22]. Loading skeleton, error and "no entry" states. The clicked word stays marked in accent. Clicking another word moves the popup; clicking the same word, Escape, the close button or outside closes it.
- **Pause while reading:** opening the popup while the video plays pauses it and shows "Paused while you read"; closing resumes it. Pressing play closes the popup.
- **Right-click** on a subtitle word cycles unknown → learning → known → ignored without opening anything; a polite live region announces the new status.
- Status changes are optimistic (word pack and open lookups), rolled back with a toast if saving fails.
- Mocks: `words` handler group (word pack, lookup, status) with invented entries, including a compound with an AI entry and words without an entry.

## Out of scope
Saving words ([22]), the full view and Details button ([20]), clickable words in the transcript (lines there are seek buttons), hover glosses, a phone sheet layout (the popup flips below the word on narrow screens), status colour settings.

## Acceptance criteria
- [x] Helpers, hooks and the watch screen tested (colours, popup, pause/resume, moving the popup, right-click, rollback).
- [x] Checked rendered at 1440 px and 390 px with mocks.
- [x] On your machine: click and right-click words on a real video; status changes stick after reload.

## Decisions
1. Colour on the video and in the transcript; only the video's words open the popup.
2. Save disabled with "coming soon" until [22].
3. Pause while the popup is open, resume on close.
