import { afterEach, describe, expect, it, vi } from "vitest";
import { readSpeed, writeSpeed } from "./speed";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("playback speed storage", () => {
  it("remembers a speed and falls back to 1× for missing or unknown values", () => {
    expect(readSpeed()).toBe(1);
    writeSpeed(1.25);
    expect(readSpeed()).toBe(1.25);
    window.localStorage.setItem("playback-speed", "3");
    expect(readSpeed()).toBe(1);
    window.localStorage.setItem("playback-speed", "fast");
    expect(readSpeed()).toBe(1);
  });

  it("works without storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeSpeed(0.5)).not.toThrow();
    expect(readSpeed()).toBe(1);
  });
});
