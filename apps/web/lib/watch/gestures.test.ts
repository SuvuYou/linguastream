import { HOVER_ACTIONS, WORD_ACTIONS } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { clickGesture, GESTURE_ROWS, isShiftEnter, WORD_ACTION_LABELS } from "./gestures";

describe("word gestures", () => {
  it("tells a click from a Shift+click, and Shift+Enter from other keys", () => {
    expect(clickGesture({ shiftKey: false })).toBe("click");
    expect(clickGesture({ shiftKey: true })).toBe("shift_click");
    expect(isShiftEnter({ key: "Enter", shiftKey: true })).toBe(true);
    expect(isShiftEnter({ key: "Enter", shiftKey: false })).toBe(false);
    expect(isShiftEnter({ key: " ", shiftKey: true })).toBe(false);
  });

  it("has a label for every action and a row for every gesture", () => {
    expect(Object.keys(WORD_ACTION_LABELS)).toEqual([...WORD_ACTIONS]);
    expect(HOVER_ACTIONS.every((action) => action in WORD_ACTION_LABELS)).toBe(true);
    expect(GESTURE_ROWS.map((row) => row.gesture)).toEqual(["hover", "click", "right_click", "shift_click"]);
  });
});
