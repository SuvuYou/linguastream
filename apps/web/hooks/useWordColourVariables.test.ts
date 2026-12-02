import { DEFAULT_PREFERENCES } from "@linguastream/contracts";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useWordColourVariables } from "./useWordColourVariables";

describe("useWordColourVariables", () => {
  it("sets the status colours on the page while mounted", () => {
    const colours = { ...DEFAULT_PREFERENCES.word_colours, unknown: { on: true, swatch: "rose" as const } };
    const { unmount } = renderHook(() => useWordColourVariables(colours));
    const style = document.documentElement.style;
    expect(style.getPropertyValue("--unknown")).toBe("#f9b4cf");
    expect(style.getPropertyValue("--unknown-ink")).toBe("#2e1a24");
    unmount();
    expect(style.getPropertyValue("--unknown")).toBe("");
  });
});
