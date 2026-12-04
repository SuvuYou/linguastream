import type { WordAction, WordGestures } from "@linguastream/contracts";

export type Gesture = keyof WordGestures;

export const WORD_ACTION_LABELS: Record<WordAction, string> = {
  off: "Off",
  popup: "Quick popup",
  details: "Full details",
  cycle: "Cycle status",
  save: "Save word",
  known: "Mark known",
};

export const GESTURE_ROWS: { gesture: Gesture; label: string; description: string }[] = [
  { gesture: "hover", label: "Hover", description: "The pointer rests on a word." },
  { gesture: "click", label: "Click", description: "A single click on a word, or Enter." },
  { gesture: "right_click", label: "Right-click", description: "A right-click, or the menu key." },
  { gesture: "shift_click", label: "Shift + click", description: "Shift and click, or Shift + Enter." },
];

export const HOVER_DELAY_MS = 400;

export function clickGesture(event: { shiftKey: boolean }): Gesture {
  return event.shiftKey ? "shift_click" : "click";
}

export function isShiftEnter(event: { key: string; shiftKey: boolean }): boolean {
  return event.key === "Enter" && event.shiftKey;
}
