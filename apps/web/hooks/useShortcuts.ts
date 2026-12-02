import { useEffect, useRef } from "react";

/**
 * One keyboard shortcut. Every screen registers all of its shortcuts through a
 * single `useShortcuts` call, which rejects two shortcuts on the same key.
 */
export interface Shortcut {
  /** `KeyboardEvent.code`, e.g. "Space" or "KeyA". */
  code: string;
  /** Needs Ctrl or Cmd (e.g. Ctrl/Cmd K). Without it the shortcut fires only when Ctrl, Cmd and Alt are up. */
  mod?: boolean;
  /** Skip while the event comes from inside these elements (CSS selector), so their own keys keep working. */
  ignoreWithin?: string;
  enabled?: boolean;
  run: () => void;
}

const TYPING_INPUTS = new Set(["text", "search", "email", "number", "password", "url", "tel"]);

export function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  if (el instanceof HTMLInputElement) return TYPING_INPUTS.has(el.type);
  return el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || el.isContentEditable;
}

const comboOf = (shortcut: Shortcut) => `${shortcut.mod ? "Mod+" : ""}${shortcut.code}`;

/** The first combo used by more than one shortcut, or null. */
export function findClash(shortcuts: Shortcut[]): string | null {
  const seen = new Set<string>();
  for (const shortcut of shortcuts) {
    const combo = comboOf(shortcut);
    if (seen.has(combo)) return combo;
    seen.add(combo);
  }
  return null;
}

export function matchShortcut(shortcuts: Shortcut[], event: KeyboardEvent): Shortcut | null {
  if (event.repeat || isTyping(event.target)) return null;
  const mod = event.ctrlKey || event.metaKey;
  for (const shortcut of shortcuts) {
    if (shortcut.enabled === false || shortcut.code !== event.code) continue;
    if (shortcut.mod ? !mod : mod || event.altKey) continue;
    if (shortcut.ignoreWithin && event.target instanceof Element && event.target.closest(shortcut.ignoreWithin)) {
      continue;
    }
    return shortcut;
  }
  return null;
}

export function useShortcuts(shortcuts: Shortcut[]) {
  const clash = findClash(shortcuts);
  if (clash) throw new Error(`Two shortcuts use ${clash}`);

  const current = useRef(shortcuts);
  useEffect(() => {
    current.current = shortcuts;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut = matchShortcut(current.current, event);
      if (!shortcut) return;
      event.preventDefault();
      shortcut.run();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
