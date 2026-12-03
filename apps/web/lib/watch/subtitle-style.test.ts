import { DEFAULT_PREFERENCES } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { contrast, subtitleFontSize, subtitleStyle, withOpacity, wordInk, wordInkVariables } from "./subtitle-style";

const ORIGINAL = DEFAULT_PREFERENCES.subtitle_style.original;

describe("subtitle style", () => {
  it("keeps today's German size at the default and scales others in proportion", () => {
    expect(subtitleFontSize(28)).toBe("clamp(17px, 5.4cqi, 28px)");
    expect(subtitleFontSize(56)).toBe("clamp(34px, 10.8cqi, 56px)");
    expect(subtitleFontSize(19)).toBe("clamp(11px, 3.66cqi, 19px)");
  });

  it("turns a hex colour and opacity into rgba", () => {
    expect(withOpacity("#08080a", 78)).toBe("rgba(8, 8, 10, 0.78)");
    expect(withOpacity("#FFFFFF", 0)).toBe("rgba(255, 255, 255, 0)");
  });

  it("maps a track style to CSS", () => {
    expect(subtitleStyle(ORIGINAL)).toEqual({
      fontSize: "clamp(17px, 5.4cqi, 28px)",
      fontFamily: "var(--font-onest), system-ui, sans-serif",
      fontWeight: 600,
      color: "#f4f4f5",
      backgroundColor: "rgba(8, 8, 10, 0.78)",
    });
    const plain = subtitleStyle({ ...ORIGINAL, bold: false, font: "lexend" });
    expect(plain).toMatchObject({ fontWeight: 400, fontFamily: "var(--font-lexend), system-ui, sans-serif" });
  });

  it("picks the light or dark word-chip text by contrast", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 0);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 0);
    expect(wordInk("#ffe08a", "#f4f4f5", "#08080a")).toBe("#08080a");
    expect(wordInk("#1b2540", "#f4f4f5", "#08080a")).toBe("#f4f4f5");
    expect(
      wordInkVariables({ ...DEFAULT_PREFERENCES.word_colours, learning: { on: true, swatch: "ochre" } }, ORIGINAL)["--learning-ink"],
    ).toBe("#f4f4f5");
    expect(wordInkVariables(DEFAULT_PREFERENCES.word_colours, { ...ORIGINAL, word_ink_dark: "navy" })).toEqual({
      "--unknown-ink": "#1b2540",
      "--learning-ink": "#1b2540",
      "--known-ink": "#1b2540",
      "--ignored-ink": "#1b2540",
    });
  });

  it("uses the swatch colours for text and background", () => {
    expect(subtitleStyle({ ...ORIGINAL, colour: "butter", background: "navy", background_opacity: 50 })).toMatchObject({
      color: "#ffe08a",
      backgroundColor: "rgba(27, 37, 64, 0.5)",
    });
  });

  it("adds a shadow or a stroke in the outline colour and opacity", () => {
    expect(subtitleStyle({ ...ORIGINAL, outline: "shadow", outline_colour: "white", outline_opacity: 50 }).textShadow).toBe(
      "0 1px 3px rgba(244, 244, 245, 0.5), 0 0 8px rgba(244, 244, 245, 0.35)",
    );
    expect(subtitleStyle({ ...ORIGINAL, outline: "outline", outline_opacity: 100 })).toMatchObject({
      WebkitTextStroke: "0.14em rgba(8, 8, 10, 1)",
      paintOrder: "stroke fill",
    });
    expect(subtitleStyle({ ...ORIGINAL, outline: "outline" }).textShadow).toBeUndefined();
  });
});
