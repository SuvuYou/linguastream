import { describe, expect, it } from "vitest";
import { DEFAULT_CARD_LAYOUT } from "./card-layout.js";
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
      hover_translation: true,
      spoken_word_colour: "accent",
      read_along_style: "underline",
      line_end: "continue",
      subtitle_style: DEFAULT_PREFERENCES.subtitle_style,
      transcript_size: "m",
      pause_while_reading: true,
      resume_on_leave: true,
      hide_controls_when_idle: false,
      word_gestures: { hover: "off", click: "popup", right_click: "cycle", shift_click: "save" },
      card_layout: DEFAULT_CARD_LAYOUT,
    });
  });

  it("defaults the subtitle style to today's look", () => {
    expect(DEFAULT_PREFERENCES.subtitle_style.original).toMatchObject({ size: 28, bold: true, background_opacity: 78 });
    expect(DEFAULT_PREFERENCES.subtitle_style.translation).toMatchObject({ size: 19, bold: false, background_opacity: 60 });
  });

  it("accepts a partial style change for one track and merges it", () => {
    expect(body.safeParse({ subtitle_style: { original: { size: 32 } } }).success).toBe(true);
    expect(body.safeParse({ subtitle_style: { translation: { colour: "ivory", outline: "shadow" } } }).success).toBe(true);
    expect(body.safeParse({ subtitle_style: { original: { outline_colour: "navy", outline_opacity: 40 } } }).success).toBe(true);
    expect(body.safeParse({ subtitle_style: { original: { background: "coral" } } }).success).toBe(true);
    const next = mergePreferences(DEFAULT_PREFERENCES, { subtitle_style: { original: { size: 32 } } });
    expect(next.subtitle_style.original).toEqual({ ...DEFAULT_PREFERENCES.subtitle_style.original, size: 32 });
    expect(next.subtitle_style.translation).toEqual(DEFAULT_PREFERENCES.subtitle_style.translation);
  });

  it("takes a light and a dark word-chip text colour on the original track only", () => {
    expect(body.safeParse({ subtitle_style: { original: { word_ink_light: "ivory", word_ink_dark: "navy" } } }).success).toBe(true);
    expect(body.safeParse({ subtitle_style: { original: { word_ink_light: "black" } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { word_ink_dark: "white" } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { translation: { word_ink_dark: "black" } } }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { subtitle_style: { original: { word_ink_dark: "navy" } } }).subtitle_style.original)
      .toEqual({ ...DEFAULT_PREFERENCES.subtitle_style.original, word_ink_dark: "navy" });
  });

  it("rejects invalid subtitle styles", () => {
    expect(body.safeParse({ subtitle_style: {} }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: {} } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { size: 11 } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { size: 65 } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { size: 20.5 } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { colour: "#f4f4f5" } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { colour: "accent" } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { outline_opacity: -1 } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { font: "comic" } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { background_opacity: 101 } } }).success).toBe(false);
    expect(body.safeParse({ subtitle_style: { original: { weight: 700 } } }).success).toBe(false);
  });

  it("accepts a transcript size", () => {
    expect(DEFAULT_PREFERENCES.transcript_size).toBe("m");
    expect(body.safeParse({ transcript_size: "l" }).success).toBe(true);
    expect(body.safeParse({ transcript_size: "xl" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { transcript_size: "s" }).transcript_size).toBe("s");
    expect(mergePreferences(DEFAULT_PREFERENCES, { line_end: "pause" }).transcript_size).toBe("m");
  });

  it("accepts the pause-while-reading switches", () => {
    expect(DEFAULT_PREFERENCES).toMatchObject({ pause_while_reading: true, resume_on_leave: true });
    expect(body.safeParse({ pause_while_reading: false }).success).toBe(true);
    expect(body.safeParse({ resume_on_leave: "no" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { resume_on_leave: false })).toMatchObject({
      pause_while_reading: true,
      resume_on_leave: false,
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
    expect(mergePreferences(DEFAULT_PREFERENCES, { hover_translation: false }).hover_translation).toBe(false);
    expect(body.safeParse({ hover_translation: "no" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { word_colours: { mode: "text" } }).mark_spoken_word).toBe(true);
  });

  it("accepts the accent or any swatch for the spoken-word mark", () => {
    expect(body.safeParse({ spoken_word_colour: "gold" }).success).toBe(true);
    expect(body.safeParse({ spoken_word_colour: "accent" }).success).toBe(true);
    expect(body.safeParse({ spoken_word_colour: "blue" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { spoken_word_colour: "gold" }).spoken_word_colour).toBe("gold");
  });

  it("accepts the four read-along styles and keeps the others on merge", () => {
    for (const style of ["underline", "highlighter", "fill", "focus"]) {
      expect(body.safeParse({ read_along_style: style }).success).toBe(true);
    }
    expect(body.safeParse({ read_along_style: "bold" }).success).toBe(false);
    const merged = mergePreferences(DEFAULT_PREFERENCES, { read_along_style: "focus" });
    expect(merged.read_along_style).toBe("focus");
    expect(merged.spoken_word_colour).toBe("accent");
    expect(mergePreferences(merged, { mark_spoken_word: false }).read_along_style).toBe("focus");
  });

  it("accepts switching idle control hiding on, off by default", () => {
    expect(DEFAULT_PREFERENCES.hide_controls_when_idle).toBe(false);
    expect(body.safeParse({ hide_controls_when_idle: true }).success).toBe(true);
    expect(body.safeParse({ hide_controls_when_idle: "on" }).success).toBe(false);
    expect(mergePreferences(DEFAULT_PREFERENCES, { hide_controls_when_idle: true }).hide_controls_when_idle).toBe(true);
  });

  it("changes one gesture at a time, and keeps hover to opening things", () => {
    const next = mergePreferences(DEFAULT_PREFERENCES, { word_gestures: { click: "details" } });
    expect(next.word_gestures).toEqual({ hover: "off", click: "details", right_click: "cycle", shift_click: "save" });
    expect(body.safeParse({ word_gestures: { hover: "popup" } }).success).toBe(true);
    expect(body.safeParse({ word_gestures: { hover: "save" } }).success).toBe(false);
    expect(body.safeParse({ word_gestures: { double_click: "known" } }).success).toBe(false);
    expect(body.safeParse({ word_gestures: {} }).success).toBe(false);
  });

  it("replaces the default card layout as a whole", () => {
    const layout = [...DEFAULT_CARD_LAYOUT].reverse().map((row) => ({ ...row, shown: true }));
    expect(mergePreferences(DEFAULT_PREFERENCES, { card_layout: layout }).card_layout).toEqual(layout);
    expect(body.safeParse({ card_layout: layout.slice(1) }).success).toBe(false);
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
      hover_translation: true,
      spoken_word_colour: "accent",
      read_along_style: "underline",
      line_end: "continue",
      subtitle_style: DEFAULT_PREFERENCES.subtitle_style,
      transcript_size: "m",
      pause_while_reading: true,
      resume_on_leave: true,
      hide_controls_when_idle: false,
      word_gestures: { hover: "off", click: "popup", right_click: "cycle", shift_click: "save" },
      card_layout: DEFAULT_CARD_LAYOUT,
    });
    expect(DEFAULT_PREFERENCES.word_colours.known.on).toBe(false);
  });
});
