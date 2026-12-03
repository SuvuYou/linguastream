import type { Line, LineEnd } from "@linguastream/contracts";
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { AbLoop } from "@/lib/watch/ab-loop";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import { useLineEnd } from "./useLineEnd";

const line = (index: number, start_ms: number, end_ms: number): Line => ({ index, start_ms, end_ms, text: `${index}`, translation: null, words: [] });
const LINES = [line(0, 1000, 3000), line(1, 3000, 5000)];

function setup(mode: LineEnd, playing = true, loop: AbLoop | null = null) {
  const clock = createPlaybackClock(2900);
  const player = { playing, toggle: vi.fn(), seek: vi.fn((ms: number) => clock.jump(ms)) };
  const hook = renderHook(({ mode }) => useLineEnd(clock, LINES, mode, player, loop), { initialProps: { mode } });
  return { clock, player, hook };
}

describe("useLineEnd", () => {
  it("pauses when playback runs past the end of the line", () => {
    const { clock, player } = setup("pause");
    clock.set(2990);
    expect(player.toggle).not.toHaveBeenCalled();
    clock.set(3010);
    expect(player.toggle).toHaveBeenCalledTimes(1);
    clock.set(3030);
    expect(player.toggle).toHaveBeenCalledTimes(1);
  });

  it("goes back to the line's start in Repeat, and keeps repeating it", () => {
    const { clock, player } = setup("repeat");
    clock.set(3010);
    expect(player.seek).toHaveBeenLastCalledWith(1000);
    clock.set(2990);
    clock.set(3005);
    expect(player.seek).toHaveBeenCalledTimes(2);
  });

  it("loops from B's end to A's start, winning over Repeat and Pause there", () => {
    const loop = { a: LINES[0]!, b: LINES[1]! };
    for (const mode of ["continue", "repeat", "pause"] as const) {
      const { clock, player } = setup(mode, true, loop);
      clock.set(4990);
      clock.set(5010);
      expect(player.seek).toHaveBeenLastCalledWith(1000);
      expect(player.toggle).not.toHaveBeenCalled();
    }
  });

  it("keeps the line-end mode inside the loop", () => {
    const { clock, player } = setup("repeat", true, { a: LINES[0]!, b: LINES[1]! });
    clock.set(3010);
    expect(player.seek).toHaveBeenLastCalledWith(1000);
    const paused = setup("pause", true, { a: LINES[0]!, b: LINES[1]! });
    paused.clock.set(3010);
    expect(paused.player.toggle).toHaveBeenCalledTimes(1);
  });

  it("ignores seeks, a paused player and Normal, and follows a mode change", () => {
    const { clock, player, hook } = setup("continue");
    clock.set(3010);
    hook.rerender({ mode: "pause" });
    clock.set(4990);
    clock.jump(5100);
    expect(player.toggle).not.toHaveBeenCalled();
    clock.set(4990);
    player.playing = false;
    clock.set(5010);
    expect(player.toggle).not.toHaveBeenCalled();
  });
});
