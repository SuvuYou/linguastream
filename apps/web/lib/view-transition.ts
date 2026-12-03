import { flushSync } from "react-dom";

export function withViewTransition(update: () => void) {
  const start = typeof document !== "undefined" ? document.startViewTransition?.bind(document) : undefined;
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!start || reduced) {
    update();
    return;
  }
  start(() => flushSync(update));
}
