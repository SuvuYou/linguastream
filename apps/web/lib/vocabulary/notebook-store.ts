import { create } from "zustand";
import { persist } from "zustand/middleware";

interface NotebookPrefs {
  hideMeanings: boolean;
  setHideMeanings(hide: boolean): void;
}

export const useNotebookPrefs = create<NotebookPrefs>()(
  persist(
    (set) => ({
      hideMeanings: false,
      setHideMeanings: (hideMeanings) => set({ hideMeanings }),
    }),
    { name: "linguastream-notebook" },
  ),
);
