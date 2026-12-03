import { afterEach, describe, expect, it, vi } from "vitest";
import { readTheater, writeTheater } from "./theater";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("theater mode storage", () => {
  it("remembers the mode and defaults to off", () => {
    expect(readTheater()).toBe(false);
    writeTheater(true);
    expect(readTheater()).toBe(true);
    writeTheater(false);
    expect(readTheater()).toBe(false);
    window.localStorage.setItem("theater-mode", "yes");
    expect(readTheater()).toBe(false);
  });

  it("works without storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => writeTheater(true)).not.toThrow();
    expect(readTheater()).toBe(false);
  });
});
