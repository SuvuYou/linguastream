import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { IDLE_MS, useIdleControls } from "./useIdleControls";

function Bar({ enabled, menuOpen = false }: { enabled: boolean; menuOpen?: boolean }) {
  const { barRef, idle, shift } = useIdleControls(enabled);
  return (
    <div ref={barRef} data-testid="bar" data-idle={idle || undefined} data-shift={shift}>
      <button type="button">Play</button>
      <button type="button" data-state={menuOpen ? "open" : "closed"}>
        Settings
      </button>
    </div>
  );
}

const bar = () => screen.getByTestId("bar");

function hover(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: matches && query === "(hover: hover)" }));
}

beforeEach(() => {
  vi.useFakeTimers();
  hover(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useIdleControls", () => {
  it("hides after three seconds without movement and comes back on movement or a key", () => {
    render(<Bar enabled />);
    act(() => vi.advanceTimersByTime(IDLE_MS - 1));
    expect(bar()).not.toHaveAttribute("data-idle");
    act(() => vi.advanceTimersByTime(1));
    expect(bar()).toHaveAttribute("data-idle");

    fireEvent.pointerMove(window);
    expect(bar()).not.toHaveAttribute("data-idle");
    act(() => vi.advanceTimersByTime(IDLE_MS - 500));
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    act(() => vi.advanceTimersByTime(IDLE_MS - 1));
    expect(bar()).not.toHaveAttribute("data-idle");
    act(() => vi.advanceTimersByTime(1));
    expect(bar()).toHaveAttribute("data-idle");
  });

  it("never hides while disabled, and shows again when it becomes disabled", () => {
    const { rerender } = render(<Bar enabled={false} />);
    act(() => vi.advanceTimersByTime(IDLE_MS * 3));
    expect(bar()).not.toHaveAttribute("data-idle");

    rerender(<Bar enabled />);
    act(() => vi.advanceTimersByTime(IDLE_MS));
    expect(bar()).toHaveAttribute("data-idle");
    rerender(<Bar enabled={false} />);
    expect(bar()).not.toHaveAttribute("data-idle");
    expect(bar()).toHaveAttribute("data-shift", "0");
  });

  it("stays while focus is inside the bar or one of its menus is open", () => {
    const { rerender } = render(<Bar enabled />);
    act(() => screen.getByRole("button", { name: "Play" }).focus());
    act(() => vi.advanceTimersByTime(IDLE_MS * 2));
    expect(bar()).not.toHaveAttribute("data-idle");

    act(() => screen.getByRole("button", { name: "Play" }).blur());
    rerender(<Bar enabled menuOpen />);
    act(() => vi.advanceTimersByTime(IDLE_MS * 2));
    expect(bar()).not.toHaveAttribute("data-idle");

    rerender(<Bar enabled />);
    act(() => vi.advanceTimersByTime(IDLE_MS));
    expect(bar()).toHaveAttribute("data-idle");
  });

  it("does nothing on screens without hover", () => {
    hover(false);
    render(<Bar enabled />);
    act(() => vi.advanceTimersByTime(IDLE_MS * 2));
    expect(bar()).not.toHaveAttribute("data-idle");
  });
});
