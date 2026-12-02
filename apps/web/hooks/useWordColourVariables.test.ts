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

  it("sets the spoken-word colour only when it isn't the accent", () => {
    const colours = DEFAULT_PREFERENCES.word_colours;
    const { rerender, unmount } = renderHook(({ spoken }) => useWordColourVariables(colours, spoken), {
      initialProps: { spoken: "accent" as "accent" | "gold" },
    });
    expect(document.documentElement.style.getPropertyValue("--spoken")).toBe("");
    rerender({ spoken: "gold" });
    expect(document.documentElement.style.getPropertyValue("--spoken")).toBe("#f9c61f");
    unmount();
    expect(document.documentElement.style.getPropertyValue("--spoken")).toBe("");
  });
});
