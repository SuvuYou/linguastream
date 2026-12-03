import { describe, expect, it } from "vitest";
import { inLoop, loopAction, loopMark, loopRange, nextLoop } from "./ab-loop";

const line = (index: number) => ({ index, start_ms: index * 1000, end_ms: index * 1000 + 900 });

describe("A–B loop", () => {
  it("sets A, then B, then starts over", () => {
    const a = nextLoop(null, line(2));
    expect(a).toEqual({ a: line(2), b: null });
    expect(loopRange(a)).toBeNull();
    const ab = nextLoop(a, line(4));
    expect(ab).toEqual({ a: line(2), b: line(4) });
    expect(loopRange(ab)).toEqual({ startMs: 2000, endMs: 4900 });
    expect(nextLoop(ab, line(7))).toEqual({ a: line(7), b: null });
  });

  it("swaps when B comes before A and allows a one-line loop", () => {
    expect(nextLoop(nextLoop(null, line(5)), line(3))).toEqual({ a: line(3), b: line(5) });
    const one = nextLoop(nextLoop(null, line(3)), line(3));
    expect(loopRange(one)).toEqual({ startMs: 3000, endMs: 3900 });
    expect(loopMark(one, 3)).toBe("AB");
  });

  it("marks and tints the lines in the loop", () => {
    const ab = { a: line(2), b: line(4) };
    expect([1, 2, 3, 4, 5].map((i) => loopMark(ab, i))).toEqual([null, "A", null, "B", null]);
    expect([1, 2, 3, 4, 5].map((i) => inLoop(ab, i))).toEqual([false, true, true, true, false]);
    expect(inLoop({ a: line(2), b: null }, 2)).toBe(false);
  });

  it("jumps to A when playback runs past the end of B", () => {
    const ab = { a: line(2), b: line(4) };
    expect(loopAction(ab, 4850, 4920)).toBe(2000);
    expect(loopAction(ab, 4850, 4900)).toBe(2000);
    expect(loopAction(ab, 3000, 3050)).toBeNull();
    expect(loopAction(ab, 4950, 5000)).toBeNull();
    expect(loopAction(ab, 4000, 6000)).toBeNull();
    expect(loopAction(ab, 4920, 4850)).toBeNull();
    expect(loopAction({ a: line(2), b: null }, 2850, 2950)).toBeNull();
    expect(loopAction(null, 4850, 4920)).toBeNull();
  });
});
