import { DARK_WORD_SWATCHES, DEFAULT_PREFERENCES, WORD_SWATCHES } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { SWATCH_COLOURS, colourVariables, subtitleColour, textColour, transcriptColour } from "./colours";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const PANEL = "#1a1a1d";
const SUBTITLE_BACKING = "#08080a";
const COLOURS = DEFAULT_PREFERENCES.word_colours;

describe("word colour palette", () => {
  it("has a colour for every swatch in the contract", () => {
    expect(Object.keys(SWATCH_COLOURS).sort()).toEqual([...WORD_SWATCHES].sort());
  });

  it.each(WORD_SWATCHES)("%s stays readable as a background and as text", (id) => {
    const { bg, ink } = SWATCH_COLOURS[id];
    expect(contrast(bg, ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(textColour(id), PANEL)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(textColour(id), SUBTITLE_BACKING)).toBeGreaterThanOrEqual(4.5);
  });

  it("has a dark shade in every family whose text is its family's lightest shade", () => {
    expect(DARK_WORD_SWATCHES).toHaveLength(10);
    for (const id of DARK_WORD_SWATCHES) {
      expect(contrast(SWATCH_COLOURS[id].bg, "#f4f4f5")).toBeGreaterThan(contrast(SWATCH_COLOURS[id].bg, "#08080a"));
      expect(textColour(id)).not.toBe(SWATCH_COLOURS[id].bg);
    }
    expect(textColour("brick")).toBe(SWATCH_COLOURS.coral.bg);
    expect(textColour("coral")).toBe(SWATCH_COLOURS.coral.bg);
    expect(colourVariables({ ...COLOURS, learning: { on: true, swatch: "ochre" } })).toMatchObject({
      "--learning": SWATCH_COLOURS.ochre.bg,
      "--learning-ink": "#f4f4f5",
      "--learning-text": SWATCH_COLOURS.butter.bg,
    });
    expect(colourVariables(COLOURS, "wine")["--spoken"]).toBe(SWATCH_COLOURS.rose.bg);
  });

  it("keeps the defaults equal to the theme's status colours", () => {
    expect(colourVariables(COLOURS)).toMatchObject({
      "--unknown": "#ffb4a3",
      "--unknown-ink": "#2e201d",
      "--learning": "#ffe08a",
      "--known": "#9ee6b8",
      "--ignored": "#c9c9cf",
    });
  });
});

describe("word colour classes", () => {
  it("colours the statuses that are on, as a background or as text", () => {
    expect(subtitleColour("unknown", COLOURS)).toBe("bg-unknown text-unknown-ink");
    expect(subtitleColour("known", COLOURS)).toBeUndefined();
    expect(subtitleColour(null, COLOURS)).toBeUndefined();
    const text = { ...COLOURS, mode: "text" as const, known: { on: true, swatch: "lime" as const } };
    expect(subtitleColour("unknown", text)).toBe("text-unknown-text");
    expect(subtitleColour("known", text)).toBe("text-known-text");
  });

  it("always uses text colour in the transcript", () => {
    expect(transcriptColour("learning", COLOURS)).toBe("text-learning-text");
    expect(transcriptColour("ignored", COLOURS)).toBeUndefined();
    expect(transcriptColour("ignored", { ...COLOURS, ignored: { on: true, swatch: "stone" } })).toBe("text-ignored-text");
  });
});
