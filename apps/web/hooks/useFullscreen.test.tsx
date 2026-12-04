import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFullscreen } from "./useFullscreen";

let element: Element | null = null;

function stubFullscreen(enabled: boolean) {
  Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => enabled });
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => element });
  document.documentElement.requestFullscreen = vi.fn(async () => {
    element = document.documentElement;
    document.dispatchEvent(new Event("fullscreenchange"));
  });
  document.exitFullscreen = vi.fn(async () => {
    element = null;
    document.dispatchEvent(new Event("fullscreenchange"));
  });
}

beforeEach(() => {
  element = null;
  stubFullscreen(true);
});

afterEach(() => {
  Reflect.deleteProperty(document, "fullscreenEnabled");
  Reflect.deleteProperty(document, "fullscreenElement");
});

describe("useFullscreen", () => {
  it("puts the whole page into fullscreen and back", async () => {
    const { result } = renderHook(() => useFullscreen());
    expect(result.current).toMatchObject({ supported: true, active: false });

    await act(async () => result.current.toggle());
    expect(document.documentElement.requestFullscreen).toHaveBeenCalledOnce();
    expect(result.current.active).toBe(true);

    await act(async () => result.current.toggle());
    expect(document.exitFullscreen).toHaveBeenCalledOnce();
    expect(result.current.active).toBe(false);
  });

  it("follows fullscreen left by the browser, such as with Esc", async () => {
    const { result } = renderHook(() => useFullscreen());
    await act(async () => result.current.toggle());
    act(() => {
      element = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    });
    expect(result.current.active).toBe(false);
  });

  it("is unsupported where the page can't go fullscreen, and ignores a refused request", async () => {
    stubFullscreen(false);
    document.documentElement.requestFullscreen = vi.fn(() => Promise.reject(new TypeError("denied")));
    const { result } = renderHook(() => useFullscreen());
    expect(result.current.supported).toBe(false);
    await act(async () => result.current.toggle());
    expect(result.current.active).toBe(false);
  });
});
