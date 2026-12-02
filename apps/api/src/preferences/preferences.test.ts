import { DEFAULT_PREFERENCES } from "@linguastream/contracts";
import { applyChange, preferencesOf } from "./preferences";

const COLOURS = DEFAULT_PREFERENCES.word_colours;

describe("preferences", () => {
  it("falls back to the defaults for missing or unknown values", () => {
    expect(preferencesOf({})).toEqual(DEFAULT_PREFERENCES);
    expect(preferencesOf(null)).toEqual(DEFAULT_PREFERENCES);
    expect(preferencesOf({ subtitle_visibility: { original: "glow", translation: "blur" } })).toEqual({
      subtitle_visibility: { original: "show", translation: "blur" },
      word_colours: COLOURS,
    });
  });

  it("reads word colours field by field, keeping the default for anything invalid", () => {
    expect(
      preferencesOf({
        word_colours: { mode: "outline", known: { on: true }, unknown: { on: "yes", swatch: "blue" }, learning: "x" },
      }).word_colours,
    ).toEqual({ ...COLOURS, known: { on: true, swatch: "mint" } });
  });

  it("merges a partial change into the full preferences", () => {
    const current = preferencesOf({ subtitle_visibility: { translation: "blur" } });
    expect(applyChange(current, { subtitle_visibility: { original: "hide" } })).toEqual({
      subtitle_visibility: { original: "hide", translation: "blur" },
      word_colours: COLOURS,
    });
  });

  it("merges word colour changes per status without touching the others", () => {
    const current = preferencesOf({ word_colours: { known: { on: true } } });
    const next = applyChange(current, { word_colours: { mode: "text", unknown: { swatch: "rose" } } });
    expect(next.word_colours).toEqual({
      ...COLOURS,
      mode: "text",
      unknown: { on: true, swatch: "rose" },
      known: { on: true, swatch: "mint" },
    });
    expect(next.subtitle_visibility).toEqual(DEFAULT_PREFERENCES.subtitle_visibility);
  });
});
