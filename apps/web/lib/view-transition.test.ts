import { afterEach, describe, expect, it, vi } from "vitest";
import { withViewTransition } from "./view-transition";

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, "startViewTransition");
});

describe("withViewTransition", () => {
  it("runs the update directly without view transitions", () => {
    const update = vi.fn();
    withViewTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("runs the update inside a view transition", () => {
    const update = vi.fn();
    const start = vi.fn((callback: () => void) => callback());
    Object.defineProperty(document, "startViewTransition", { value: start, configurable: true });
    withViewTransition(update);
    expect(start).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("skips the animation when reduced motion is asked for", () => {
    const update = vi.fn();
    const start = vi.fn();
    Object.defineProperty(document, "startViewTransition", { value: start, configurable: true });
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce") }));
    withViewTransition(update);
    expect(start).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);
  });
});
