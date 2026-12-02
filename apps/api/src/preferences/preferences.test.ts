import { applyChange, preferencesOf } from "./preferences";

describe("preferences", () => {
  it("falls back to show / show for missing or unknown values", () => {
    const shown = { subtitle_visibility: { original: "show", translation: "show" } };
    expect(preferencesOf({})).toEqual(shown);
    expect(preferencesOf(null)).toEqual(shown);
    expect(preferencesOf({ subtitle_visibility: { original: "glow", translation: "blur" } })).toEqual({
      subtitle_visibility: { original: "show", translation: "blur" },
    });
  });

  it("merges a partial change into the full preferences", () => {
    const current = preferencesOf({ subtitle_visibility: { translation: "blur" } });
    expect(applyChange(current, { subtitle_visibility: { original: "hide" } })).toEqual({
      subtitle_visibility: { original: "hide", translation: "blur" },
    });
  });
});
