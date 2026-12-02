import { create } from "zustand";
import type { SearchScope } from "@linguastream/contracts";
import { persist } from "zustand/middleware";

interface SearchOverlayState {
  open: boolean;
  query: string;
  exact: boolean;
  scope: SearchScope;
  setOpen(open: boolean): void;
  toggle(): void;
  setQuery(query: string): void;
  toggleExact(): void;
  setScope(scope: SearchScope): void;
}

export const useSearchOverlay = create<SearchOverlayState>()(
  persist(
    (set) => ({
      open: false,
      query: "",
      exact: false,
      scope: "original",
      setOpen: (open) => set({ open }),
      toggle: () => set((state) => ({ open: !state.open })),
      setQuery: (query) => set({ query }),
      toggleExact: () => set((state) => ({ exact: !state.exact })),
      setScope: (scope) => set({ scope }),
    }),
    { name: "linguastream-search", partialize: (state) => ({ exact: state.exact, scope: state.scope }) },
  ),
);
