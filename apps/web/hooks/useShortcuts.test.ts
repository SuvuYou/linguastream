import { fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { findClash, isTyping, matchShortcut, useShortcuts, type Shortcut } from "./useShortcuts";

const key = (code: string, init: KeyboardEventInit = {}, target?: Element) => {
  const event = new KeyboardEvent("keydown", { code, ...init });
  if (target) Object.defineProperty(event, "target", { value: target });
  return event;
};

describe("matchShortcut", () => {
  const plain: Shortcut = { code: "KeyA", run: vi.fn() };
  const withMod: Shortcut = { code: "KeyK", mod: true, run: vi.fn() };

  it("matches a plain key only without Ctrl, Cmd or Alt", () => {
    expect(matchShortcut([plain], key("KeyA"))).toBe(plain);
    expect(matchShortcut([plain], key("KeyA", { shiftKey: true }))).toBe(plain);
    expect(matchShortcut([plain], key("KeyA", { ctrlKey: true }))).toBeNull();
    expect(matchShortcut([plain], key("KeyA", { metaKey: true }))).toBeNull();
    expect(matchShortcut([plain], key("KeyA", { altKey: true }))).toBeNull();
  });

  it("matches a Mod shortcut with Ctrl or Cmd only", () => {
    expect(matchShortcut([withMod], key("KeyK", { ctrlKey: true }))).toBe(withMod);
    expect(matchShortcut([withMod], key("KeyK", { metaKey: true }))).toBe(withMod);
    expect(matchShortcut([withMod], key("KeyK"))).toBeNull();
  });

  it("skips repeats, typing, disabled shortcuts and ignored elements", () => {
    const input = document.createElement("input");
    const button = document.createElement("button");
    expect(matchShortcut([plain], key("KeyA", { repeat: true }))).toBeNull();
    expect(matchShortcut([plain], key("KeyA", {}, input))).toBeNull();
    expect(matchShortcut([{ ...plain, enabled: false }], key("KeyA"))).toBeNull();
    expect(matchShortcut([{ ...plain, ignoreWithin: "button" }], key("KeyA", {}, button))).toBeNull();
  });
});

describe("isTyping", () => {
  it("is true for text fields and editable content, false for other inputs", () => {
    const text = document.createElement("input");
    const range = Object.assign(document.createElement("input"), { type: "range" });
    expect(isTyping(text)).toBe(true);
    expect(isTyping(document.createElement("textarea"))).toBe(true);
    expect(isTyping(range)).toBe(false);
    expect(isTyping(null)).toBe(false);
  });
});

describe("findClash", () => {
  it("finds two shortcuts on the same combo", () => {
    expect(findClash([{ code: "KeyK", run: vi.fn() }, { code: "KeyK", mod: true, run: vi.fn() }])).toBeNull();
    expect(findClash([{ code: "KeyK", run: vi.fn() }, { code: "KeyK", run: vi.fn() }])).toBe("KeyK");
  });
});

describe("useShortcuts", () => {
  it("runs the latest handler and prevents the default action", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ run }) => useShortcuts([{ code: "KeyD", run }]), {
      initialProps: { run: first },
    });
    rerender({ run: second });
    const event = key("KeyD", { cancelable: true });
    fireEvent(window, event);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it("throws when two shortcuts clash", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      renderHook(() => useShortcuts([{ code: "Space", run: vi.fn() }, { code: "Space", run: vi.fn() }])),
    ).toThrow("Two shortcuts use Space");
  });
});
