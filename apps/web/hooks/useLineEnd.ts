"use client";

import type { Line, LineEnd } from "@linguastream/contracts";
import { useEffect, useRef } from "react";
import { loopAction, type AbLoop } from "@/lib/watch/ab-loop";
import { lineEndAction } from "@/lib/watch/line-end";
import type { PlaybackClock } from "@/lib/watch/playback-clock";

/** Pauses or repeats at the end of each line while the player runs through it (D-153). */
export function useLineEnd(
  clock: PlaybackClock,
  lines: readonly Line[] | null,
  mode: LineEnd,
  player: { playing: boolean; toggle(): void; seek(ms: number): void },
  loop: AbLoop | null = null,
) {
  const latest = useRef({ lines, mode, player, loop });
  useEffect(() => {
    latest.current = { lines, mode, player, loop };
  });

  useEffect(() => {
    let from = clock.get();
    let jumps = clock.jumps();
    return clock.subscribe(() => {
      const to = clock.get();
      const seeked = clock.jumps() !== jumps;
      jumps = clock.jumps();
      const previous = from;
      from = to;
      const { lines, mode, player, loop } = latest.current;
      if (seeked || !lines || !player.playing) return;
      const loopStart = loopAction(loop, previous, to);
      if (loopStart !== null) {
        player.seek(loopStart);
        return;
      }
      const action = lineEndAction(lines, previous, to, mode);
      if (!action) return;
      if ("seek" in action) player.seek(action.seek);
      else player.toggle();
    });
  }, [clock]);
}
