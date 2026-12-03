import { create } from "zustand";

export const SETTINGS_SECTIONS = [
  { id: "word-colours", label: "Word colours" },
  { id: "subtitles", label: "Subtitles" },
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number]["id"];

interface SettingsDialogState {
  open: boolean;
  section: SettingsSection;
  setOpen(open: boolean): void;
  setSection(section: SettingsSection): void;
  show(section: SettingsSection): void;
}

export const useSettingsDialog = create<SettingsDialogState>()((set) => ({
  open: false,
  section: "word-colours",
  setOpen: (open) => set({ open }),
  setSection: (section) => set({ section }),
  show: (section) => set({ open: true, section }),
}));
