import { useSyncExternalStore } from "react";

export interface PlaybackClock {
  get(): number;
  set(ms: number): void;
  /** Moves the clock because of a seek, not playback; `jumps()` counts these. */
  jump(ms: number): void;
  jumps(): number;
  subscribe(listener: () => void): () => void;
}

export function createPlaybackClock(initialMs = 0): PlaybackClock {
  let ms = initialMs;
  let jumps = 0;
  const listeners = new Set<() => void>();
  const set = (next: number) => {
    if (next === ms) return;
    ms = next;
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => ms,
    set,
    jump(next) {
      jumps++;
      set(next);
    },
    jumps: () => jumps,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useClockValue<T extends string | number | boolean | null>(
  clock: PlaybackClock,
  select: (ms: number) => T,
): T {
  return useSyncExternalStore(
    clock.subscribe,
    () => select(clock.get()),
    () => select(clock.get()),
  );
}
