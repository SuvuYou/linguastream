import { create } from "zustand";

interface SearchOverlayState {
  open: boolean;
  query: string;
  setOpen(open: boolean): void;
  toggle(): void;
  setQuery(query: string): void;
}

export const useSearchOverlay = create<SearchOverlayState>()((set) => ({
  open: false,
  query: "",
  setOpen: (open) => set({ open }),
  toggle: () => set((state) => ({ open: !state.open })),
  setQuery: (query) => set({ query }),
}));
