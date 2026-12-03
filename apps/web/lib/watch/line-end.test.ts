import type { Line } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { lineEndAction } from "./line-end";

const line = (index: number, start_ms: number, end_ms: number): Line => ({ index, start_ms, end_ms, text: `${index}`, translation: null, words: [] });
const LINES = [line(0, 1000, 3000), line(1, 3000, 5000), line(2, 8000, 9000)];

describe("lineEndAction", () => {
  it("pauses or repeats when playback runs past the end of its line", () => {
    expect(lineEndAction(LINES, 2980, 3010, "pause")).toEqual({ pause: true });
    expect(lineEndAction(LINES, 2980, 3010, "repeat")).toEqual({ seek: 1000 });
    expect(lineEndAction(LINES, 4990, 5020, "repeat")).toEqual({ seek: 3000 });
  });

  it("does nothing in Normal, inside a line, in a gap, backwards or on big jumps", () => {
    expect(lineEndAction(LINES, 2980, 3010, "continue")).toBeNull();
    expect(lineEndAction(LINES, 2000, 2016, "pause")).toBeNull();
    expect(lineEndAction(LINES, 6000, 6016, "pause")).toBeNull();
    expect(lineEndAction(LINES, 3010, 1000, "repeat")).toBeNull();
    expect(lineEndAction(LINES, 2500, 8500, "pause")).toBeNull();
    expect(lineEndAction([], 2980, 3010, "pause")).toBeNull();
  });
});
