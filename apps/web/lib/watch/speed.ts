export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

const KEY = "playback-speed";

export function readSpeed(): number {
  try {
    const stored = Number(window.localStorage.getItem(KEY));
    return (SPEEDS as readonly number[]).includes(stored) ? stored : 1;
  } catch {
    return 1;
  }
}

export function writeSpeed(speed: number) {
  try {
    window.localStorage.setItem(KEY, String(speed));
  } catch {
    return;
  }
}
