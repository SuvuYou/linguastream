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
      mark_spoken_word: true,
      spoken_word_colour: "accent",
      line_end: "continue",
    });
  });

  it("accepts a line-end mode", () => {
    expect(body.safeParse({ line_end: "repeat" }).success).toBe(true);
    expect(body.safeParse({ line_end: "loop" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { line_end: "pause" }).line_end).toBe("pause");
    expect(mergePreferences(DEFAULT_PREFERENCES, { mark_spoken_word: false }).line_end).toBe("continue");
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

  it("accepts turning the spoken-word mark off", () => {
    expect(body.safeParse({ mark_spoken_word: false }).success).toBe(true);
    expect(body.safeParse({ mark_spoken_word: "no" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { mark_spoken_word: false }).mark_spoken_word).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { word_colours: { mode: "text" } }).mark_spoken_word).toBe(true);
  });

  it("accepts the accent or any swatch for the spoken-word mark", () => {
    expect(body.safeParse({ spoken_word_colour: "gold" }).success).toBe(true);
    expect(body.safeParse({ spoken_word_colour: "accent" }).success).toBe(true);
    expect(body.safeParse({ spoken_word_colour: "blue" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { spoken_word_colour: "gold" }).spoken_word_colour).toBe("gold");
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
      mark_spoken_word: true,
      spoken_word_colour: "accent",
      line_end: "continue",
    });
    expect(DEFAULT_PREFERENCES.word_colours.known.on).toBe(false);
  });
});
