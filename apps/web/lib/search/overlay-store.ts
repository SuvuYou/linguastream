import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SearchOverlayState {
  open: boolean;
  query: string;
  exact: boolean;
  setOpen(open: boolean): void;
  toggle(): void;
  setQuery(query: string): void;
  toggleExact(): void;
}

export const useSearchOverlay = create<SearchOverlayState>()(
  persist(
    (set) => ({
      open: false,
      query: "",
      exact: false,
      setOpen: (open) => set({ open }),
      toggle: () => set((state) => ({ open: !state.open })),
      setQuery: (query) => set({ query }),
      toggleExact: () => set((state) => ({ exact: !state.exact })),
    }),
    { name: "linguastream-search", partialize: (state) => ({ exact: state.exact }) },
  ),
);
