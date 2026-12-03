import { act, renderHook } from "@testing-library/react";
import type { PointerEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { useReadingPause } from "./useReadingPause";

const mouse = { pointerType: "mouse" } as PointerEvent;
const touch = { pointerType: "touch" } as PointerEvent;

function setup(initial: { playing?: boolean; enabled?: boolean; resume?: boolean; holding?: boolean } = {}) {
  const props = { playing: true, enabled: true, resume: true, holding: false, ...initial };
  const toggle = vi.fn(() => {
    props.playing = !props.playing;
    queueMicrotask(() => view.rerender({ ...props }));
  });
  const view = renderHook(
    (p: typeof props) => useReadingPause({ playing: p.playing, toggle }, p),
    { initialProps: { ...props } },
  );
  const set = (change: Partial<typeof props>) => {
    Object.assign(props, change);
    view.rerender({ ...props });
  };
  return { result: view.result, toggle, props, set };
}

describe("useReadingPause", () => {
  it("pauses on mouse enter while playing and resumes on leave", async () => {
    const { result, toggle, props } = setup();
    await act(async () => result.current.onPointerEnter(mouse));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(props.playing).toBe(false);
    expect(result.current.paused).toBe(true);
    await act(async () => result.current.onPointerLeave(mouse));
    expect(toggle).toHaveBeenCalledTimes(2);
    expect(props.playing).toBe(true);
    expect(result.current.paused).toBe(false);
  });

  it("does nothing for touch, when already paused or when switched off", async () => {
    const touchCase = setup();
    await act(async () => touchCase.result.current.onPointerEnter(touch));
    expect(touchCase.toggle).not.toHaveBeenCalled();

    const pausedCase = setup({ playing: false });
    await act(async () => pausedCase.result.current.onPointerEnter(mouse));
    await act(async () => pausedCase.result.current.onPointerLeave(mouse));
    expect(pausedCase.toggle).not.toHaveBeenCalled();

    const offCase = setup({ enabled: false });
    await act(async () => offCase.result.current.onPointerEnter(mouse));
    expect(offCase.toggle).not.toHaveBeenCalled();
  });

  it("stays paused on leave when resume is off, but clears the chip", async () => {
    const { result, toggle, props } = setup({ resume: false });
    await act(async () => result.current.onPointerEnter(mouse));
    await act(async () => result.current.onPointerLeave(mouse));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(props.playing).toBe(false);
    expect(result.current.paused).toBe(false);
  });

  it("cancels when play is pressed while hovering and doesn't pause again until re-entered", async () => {
    const { result, toggle, set } = setup();
    await act(async () => result.current.onPointerEnter(mouse));
    await act(async () => set({ playing: true }));
    expect(result.current.paused).toBe(false);
    await act(async () => result.current.onPointerLeave(mouse));
    expect(toggle).toHaveBeenCalledTimes(1);
    await act(async () => result.current.onPointerEnter(mouse));
    expect(toggle).toHaveBeenCalledTimes(2);
  });

  it("holds the pause while a popup is open and resumes once it closes off the lines", async () => {
    const { result, toggle, props, set } = setup();
    await act(async () => result.current.onPointerEnter(mouse));
    await act(async () => set({ holding: true }));
    await act(async () => result.current.onPointerLeave(mouse));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(result.current.paused).toBe(true);
    await act(async () => set({ holding: false }));
    expect(toggle).toHaveBeenCalledTimes(2);
    expect(props.playing).toBe(true);
    expect(result.current.paused).toBe(false);
  });

  it("keeps the pause when the popup closes with the pointer back on the lines", async () => {
    const { result, toggle, set } = setup();
    await act(async () => result.current.onPointerEnter(mouse));
    await act(async () => set({ holding: true }));
    await act(async () => result.current.onPointerLeave(mouse));
    await act(async () => result.current.onPointerEnter(mouse));
    await act(async () => set({ holding: false }));
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(result.current.paused).toBe(true);
  });
});
