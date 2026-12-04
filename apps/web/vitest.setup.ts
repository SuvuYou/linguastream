import "@testing-library/jest-dom";
import { beforeEach, vi } from "vitest";
import { FakeEventSource } from "./helpers/tests/fake-event-source";

const jsdomWindow = (globalThis as { jsdom?: { window: Window } }).jsdom?.window;

function usable(storage: Storage | undefined): boolean {
  try {
    return typeof storage?.getItem === "function" && typeof storage.clear === "function";
  } catch {
    return false;
  }
}

for (const name of ["localStorage", "sessionStorage"] as const) {
  let current: Storage | undefined;
  try {
    current = globalThis[name];
  } catch {
    current = undefined;
  }
  if (!usable(current) && jsdomWindow) {
    const storage = jsdomWindow[name];
    Object.defineProperty(globalThis, name, { configurable: true, get: () => storage });
    if (typeof window !== "undefined" && window !== globalThis)
      Object.defineProperty(window, name, { configurable: true, get: () => storage });
  }
}

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverMock;

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

(globalThis as { EventSource?: unknown }).EventSource = FakeEventSource;

// Radix Select and other pointer-driven primitives call these, which jsdom lacks.
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

beforeEach(() => {
  FakeEventSource.instances = [];
});
