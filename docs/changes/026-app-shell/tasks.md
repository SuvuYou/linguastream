# 026 – Tasks

- [x] 1. `TopNav` (logo, three links, current page), `AccountMenu` (initials, name and email, sign out with Firebase imported on demand).
- [x] 2. `app/dashboard/layout.tsx` without `SidebarProvider` and `Navbar`; layout test rewritten.
- [x] 3. Tests; screenshots at 1440 and 390.
- [x] 4. Docs and D-104.
- [x] 4a. Bar content limited to the page width (1400 px); Decks, deck details, Study and the study empty / complete states use the same container (`mx-auto max-w-[1400px] p-6`).
- [ ] 5. On your machine: the checks; click through Library, Decks, Study; sign out.
- [ ] 6. Delete the old sidebar (now unused):
  - `apps/web/components/layout/Navbar.tsx` and `Navbar.test.tsx`
  - `apps/web/components/features/signin/SignOutButton.tsx` and `SignOutButton.test.tsx`

## Notes
- `components/ui/sidebar.tsx` (shadcn) is no longer used by anything; it's part of the generated UI kit, so it stays until the redesign decides.
- The sign-out request is still a plain `fetch` to the Next route `/api/auth/session`, as before; that route has no contract in `@linguastream/contracts`.
