import type { Line, LineEnd } from "@linguastream/contracts";
import { activeIndex } from "./lines";

/** A step longer than this between two clock readings is not playback (a stalled tab, a missed seek). */
export const MAX_PLAYBACK_STEP_MS = 1000;

export type LineEndAction = { pause: true } | { seek: number };

/** What to do when playback moves from `fromMs` to `toMs`: act only when it runs past the end of the line it was in. */
export function lineEndAction(lines: readonly Line[], fromMs: number, toMs: number, mode: LineEnd): LineEndAction | null {
  if (mode === "continue" || toMs <= fromMs || toMs - fromMs > MAX_PLAYBACK_STEP_MS) return null;
  const i = activeIndex(lines, fromMs);
  if (i < 0 || toMs < lines[i]!.end_ms) return null;
  return mode === "pause" ? { pause: true } : { seek: lines[i]!.start_ms };
}
