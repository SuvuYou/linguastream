import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "@/helpers/tests/memory-storage";
import { formatInterval, readDirection, writeDirection } from "./intervals";

const NOW = new Date("2026-12-01T10:00:00Z");
const after = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000).toISOString();

describe("formatInterval", () => {
  it("speaks in minutes, hours, days, months and years", () => {
    expect(formatInterval(after(0.2), NOW)).toBe("<1 min");
    expect(formatInterval(after(10), NOW)).toBe("10 min");
    expect(formatInterval(after(180), NOW)).toBe("3 h");
    expect(formatInterval(after(1440), NOW)).toBe("1 day");
    expect(formatInterval(after(1440 * 9), NOW)).toBe("9 days");
    expect(formatInterval(after(1440 * 95), NOW)).toBe("3 mo");
    expect(formatInterval(after(1440 * 800), NOW)).toBe("2.2 y");
  });
});

describe("direction", () => {
  beforeEach(() => vi.stubGlobal("localStorage", memoryStorage()));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("remembers the direction and falls back to word first", () => {
    expect(readDirection()).toBe("word");
    writeDirection("meaning");
    expect(readDirection()).toBe("meaning");
    writeDirection("word");
    vi.spyOn(window.localStorage, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readDirection()).toBe("word");
  });
});
