import type { Line } from "@linguastream/contracts";
import { MAX_PLAYBACK_STEP_MS } from "./line-end";

export type LoopLine = Pick<Line, "index" | "start_ms" | "end_ms">;

export interface AbLoop {
  a: LoopLine;
  b: LoopLine | null;
}

const pick = (line: LoopLine): LoopLine => ({ index: line.index, start_ms: line.start_ms, end_ms: line.end_ms });

export function nextLoop(loop: AbLoop | null, line: LoopLine): AbLoop {
  if (!loop || loop.b) return { a: pick(line), b: null };
  return line.index < loop.a.index ? { a: pick(line), b: loop.a } : { a: loop.a, b: pick(line) };
}

export function loopRange(loop: AbLoop | null): { startMs: number; endMs: number } | null {
  return loop?.b ? { startMs: loop.a.start_ms, endMs: loop.b.end_ms } : null;
}

export function loopMark(loop: AbLoop | null, index: number): "A" | "B" | "AB" | null {
  if (!loop) return null;
  const a = loop.a.index === index;
  const b = loop.b?.index === index;
  return a && b ? "AB" : a ? "A" : b ? "B" : null;
}

export function inLoop(loop: AbLoop | null, index: number): boolean {
  return !!loop?.b && index >= loop.a.index && index <= loop.b.index;
}

export function loopAction(loop: AbLoop | null, fromMs: number, toMs: number): number | null {
  const range = loopRange(loop);
  if (!range || toMs <= fromMs || toMs - fromMs > MAX_PLAYBACK_STEP_MS) return null;
  return fromMs < range.endMs && toMs >= range.endMs ? range.startMs : null;
}
