import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES, UserPreferences, mergePreferences, updatePreferencesRoute } from "./preferences.js";

const body = updatePreferencesRoute.body!;

describe("preferences contracts", () => {
  it("defaults to both tracks shown and today's word colours", () => {
    expect(UserPreferences.parse(DEFAULT_PREFERENCES)).toEqual({
      subtitle_visibility: { original: "show", translation: "show" },
      word_colours: {
        mode: "background",
        unknown: { on: true, swatch: "coral" },
        learning: { on: true, swatch: "butter" },
        known: { on: false, swatch: "mint" },
        ignored: { on: false, swatch: "stone" },
      },
    });
  });

  it("accepts a change to one track", () => {
    expect(body.safeParse({ subtitle_visibility: { translation: "blur" } }).success).toBe(true);
    expect(body.safeParse({ subtitle_visibility: { original: "hide", translation: "show" } }).success).toBe(true);
  });

  it("accepts a change to one word colour field", () => {
    expect(body.safeParse({ word_colours: { mode: "text" } }).success).toBe(true);
    expect(body.safeParse({ word_colours: { known: { on: true } } }).success).toBe(true);
    expect(body.safeParse({ word_colours: { unknown: { swatch: "rose" } } }).success).toBe(true);
  });

  it("rejects empty changes, unknown values and unknown keys", () => {
    expect(body.safeParse({}).success).toBe(false);
    expect(body.safeParse({ subtitle_visibility: {} }).success).toBe(false);
    expect(body.safeParse({ subtitle_visibility: { original: "dim" } }).success).toBe(false);
    expect(body.safeParse({ subtitle_visibility: { original: "show", size: 2 } }).success).toBe(false);
    expect(body.safeParse({ word_colours: {} }).success).toBe(false);
    expect(body.safeParse({ word_colours: { known: {} } }).success).toBe(false);
    expect(body.safeParse({ word_colours: { known: { swatch: "blue" } } }).success).toBe(false);
    expect(body.safeParse({ word_colours: { mode: "outline" } }).success).toBe(false);
    expect(body.safeParse({ word_colours: { saved: { on: true } } }).success).toBe(false);
    expect(body.safeParse({ theme: "dark" }).success).toBe(false);
  });

  it("merges a change per field, keeping everything it doesn't mention", () => {
    const next = mergePreferences(DEFAULT_PREFERENCES, {
      subtitle_visibility: { translation: "blur" },
      word_colours: { mode: "text", known: { on: true } },
    });
    expect(next).toEqual({
      subtitle_visibility: { original: "show", translation: "blur" },
      word_colours: { ...DEFAULT_PREFERENCES.word_colours, mode: "text", known: { on: true, swatch: "mint" } },
    });
    expect(DEFAULT_PREFERENCES.word_colours.known.on).toBe(false);
  });
});
