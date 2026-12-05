import { DEFAULT_CARD_LAYOUT, DEFAULT_PREFERENCES } from "@linguastream/contracts";
import { applyChange, preferencesOf } from "./preferences";

const COLOURS = DEFAULT_PREFERENCES.word_colours;

describe("preferences", () => {
  it("falls back to the defaults for missing or unknown values", () => {
    expect(preferencesOf({})).toEqual(DEFAULT_PREFERENCES);
    expect(preferencesOf(null)).toEqual(DEFAULT_PREFERENCES);
    expect(preferencesOf({ subtitle_visibility: { original: "glow", translation: "blur" } })).toEqual({
      subtitle_visibility: { original: "show", translation: "blur" },
      word_colours: COLOURS,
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

  it("reads word colours field by field, keeping the default for anything invalid", () => {
    expect(
      preferencesOf({
        word_colours: { mode: "outline", known: { on: true }, unknown: { on: "yes", swatch: "blue" }, learning: "x" },
      }).word_colours,
    ).toEqual({ ...COLOURS, known: { on: true, swatch: "mint" } });
  });

  it("reads the spoken-word mark, defaulting to on", () => {
    expect(preferencesOf({ mark_spoken_word: false }).mark_spoken_word).toBe(false);
    expect(preferencesOf({ mark_spoken_word: "off" }).mark_spoken_word).toBe(true);
    expect(preferencesOf({ hover_translation: false }).hover_translation).toBe(false);
    expect(preferencesOf({ hover_translation: "off" }).hover_translation).toBe(true);
    expect(preferencesOf({ spoken_word_colour: "gold" }).spoken_word_colour).toBe("gold");
    expect(preferencesOf({ spoken_word_colour: "neon" }).spoken_word_colour).toBe("accent");
    expect(preferencesOf({ read_along_style: "focus" }).read_along_style).toBe("focus");
    expect(preferencesOf({ read_along_style: "bold" }).read_along_style).toBe("underline");
    expect(preferencesOf({ hide_controls_when_idle: true }).hide_controls_when_idle).toBe(true);
    expect(preferencesOf({ hide_controls_when_idle: "yes" }).hide_controls_when_idle).toBe(false);
    expect(preferencesOf({ word_gestures: { click: "details", hover: "save", shift_click: "fly" } }).word_gestures).toEqual({
      hover: "off",
      click: "details",
      right_click: "cycle",
      shift_click: "save",
    });
    expect(preferencesOf({ card_layout: [{ section: "clip", shown: false }] }).card_layout).toEqual(DEFAULT_CARD_LAYOUT);
    const reversed = [...DEFAULT_CARD_LAYOUT].reverse();
    expect(preferencesOf({ card_layout: reversed }).card_layout).toEqual(reversed);
  });

  it("reads the pause-while-reading switches, defaulting to on", () => {
    expect(preferencesOf({ pause_while_reading: false, resume_on_leave: false })).toMatchObject({
      pause_while_reading: false,
      resume_on_leave: false,
    });
    expect(preferencesOf({ pause_while_reading: "off", resume_on_leave: 0 })).toMatchObject({
      pause_while_reading: true,
      resume_on_leave: true,
      hide_controls_when_idle: false,
      word_gestures: { hover: "off", click: "popup", right_click: "cycle", shift_click: "save" },
      card_layout: DEFAULT_CARD_LAYOUT,
    });
  });

  it("reads the transcript size, defaulting to m", () => {
    expect(preferencesOf({ transcript_size: "l" }).transcript_size).toBe("l");
    expect(preferencesOf({ transcript_size: "huge" }).transcript_size).toBe("m");
  });

  it("reads the line-end mode, defaulting to continue", () => {
    expect(preferencesOf({ line_end: "repeat" }).line_end).toBe("repeat");
    expect(preferencesOf({ line_end: "loop" }).line_end).toBe("continue");
  });

  it("reads the subtitle style per track, falling back to that track's defaults", () => {
    const original = { ...DEFAULT_PREFERENCES.subtitle_style.original, size: 36, font: "lexend" };
    expect(preferencesOf({ subtitle_style: { original, translation: { size: 500 } } }).subtitle_style).toEqual({
      original,
      translation: DEFAULT_PREFERENCES.subtitle_style.translation,
    });
    expect(preferencesOf({ subtitle_style: "big" }).subtitle_style).toEqual(DEFAULT_PREFERENCES.subtitle_style);
    const hex = { ...DEFAULT_PREFERENCES.subtitle_style.original, colour: "#f4f4f5" };
    const withoutInk: Record<string, unknown> = { ...DEFAULT_PREFERENCES.subtitle_style.original };
    delete withoutInk.word_ink_light;
    delete withoutInk.word_ink_dark;
    expect(preferencesOf({ subtitle_style: { original: { ...withoutInk, size: 40 } } }).subtitle_style.original).toEqual({
      ...DEFAULT_PREFERENCES.subtitle_style.original,
      size: 40,
    });
    expect(preferencesOf({ subtitle_style: { original: hex } }).subtitle_style.original).toEqual(
      DEFAULT_PREFERENCES.subtitle_style.original,
    );
  });

  it("merges a style change into one track", () => {
    const next = applyChange(DEFAULT_PREFERENCES, { subtitle_style: { translation: { outline: "outline" } } });
    expect(next.subtitle_style.translation.outline).toBe("outline");
    expect(next.subtitle_style.original).toEqual(DEFAULT_PREFERENCES.subtitle_style.original);
  });

  it("merges a partial change into the full preferences", () => {
    const current = preferencesOf({ subtitle_visibility: { translation: "blur" } });
    expect(applyChange(current, { subtitle_visibility: { original: "hide" } })).toEqual({
      subtitle_visibility: { original: "hide", translation: "blur" },
      word_colours: COLOURS,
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
