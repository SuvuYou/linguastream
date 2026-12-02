# 026 – App shell: navigation for signed-in pages
Status: done
Roadmap step: B4 (Trello Core card [33]; D-089, D-091; D-104)

## Problem
Every signed-in page sat in the old shadcn sidebar (`components/layout/Navbar.tsx`) with "Personal" and "Decks" links and a sign-out button at the bottom. It didn't match the Theme Studio design, took a column of width on phones, and had no account information.

## Goal
- **Top navigation** (`components/layout/TopNav.tsx`) in the Theme Studio look: the logo (accent square + "LinguaStream", links to the library), links **Library** (`/dashboard/personal`), **Decks** (`/dashboard/decks`) and **Study** (`/dashboard/study`), the current page marked (`aria-current`, also for sub-pages such as a deck), sticky at the top.
- **Account menu** (`components/layout/AccountMenu.tsx`): a round avatar with the user's initials; the menu shows the name and email and **Sign out** (Firebase sign-out, `DELETE /api/auth/session`, then the sign-in page). Firebase loads only when the user signs out.
- `app/dashboard/layout.tsx`: top navigation, the page, the processing toasts. No sidebar.
- The bar's content and every signed-in page share one width: at most 1400 px, centred, 24 px padding (16 px below 560 px). The Decks, deck details and Study pages lost the inset spacing they had for the sidebar.
- Phones: the wordmark hides below 560 px (the logo square stays), the links scroll sideways if they ever don't fit.
- The watch page keeps its own full-screen layout with the back link (it isn't under `/dashboard`).

## Out of scope
- Vocabulary and Review pages from the design (they come with B5/B6); the ⌘K search button (search returns with C2).
- Restyling the Decks and Study pages beyond their outer spacing.

## Acceptance criteria
- [x] Top navigation and account menu with tests; layout test updated.
- [x] Screenshots at 1440 px and 390 px.
- [x] `pnpm lint && pnpm typecheck && pnpm test` pass.
- [x] Docs: target platform, D-104.
- [ ] By hand: Library, Decks and Study open from the bar; sign out works.

## Decisions
1. Top bar instead of a sidebar (D-104).
