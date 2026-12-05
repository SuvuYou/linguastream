import { z } from "zod";
import { CardLayout, DEFAULT_CARD_LAYOUT } from "./card-layout.js";
import { defineRoute } from "./route.js";

export const TrackVisibility = z.enum(["show", "blur", "hide"]);

export type TrackVisibility = z.infer<typeof TrackVisibility>;

export const SubtitleVisibility = z.object({
  original: TrackVisibility,
  translation: TrackVisibility,
});

export type SubtitleVisibility = z.infer<typeof SubtitleVisibility>;

export const DARK_WORD_SWATCHES = [
  "brick", "rust", "ochre", "olive", "forest",
  "deepsea", "indigo", "plum", "wine", "graphite",
] as const;

export const WORD_SWATCHES = [
  "coral", "salmon", "tomato", "brick",
  "peach", "apricot", "tangerine", "rust",
  "butter", "sunflower", "gold", "ochre",
  "lime", "chartreuse", "leaf", "olive",
  "mint", "jade", "emerald", "forest",
  "seafoam", "aqua", "teal", "deepsea",
  "lavender", "iris", "violet", "indigo",
  "orchid", "mauve", "amethyst", "plum",
  "rose", "pink", "fuchsia", "wine",
  "stone", "silver", "slate", "graphite",
] as const;

type LightWordSwatch = Exclude<(typeof WORD_SWATCHES)[number], (typeof DARK_WORD_SWATCHES)[number]>;

const isLightWordSwatch = (swatch: (typeof WORD_SWATCHES)[number]): swatch is LightWordSwatch =>
  !(DARK_WORD_SWATCHES as readonly string[]).includes(swatch);

export const WordSwatch = z.enum(WORD_SWATCHES);

export type WordSwatch = z.infer<typeof WordSwatch>;

export const SpokenWordColour = z.enum(["accent", ...WORD_SWATCHES]);

export type SpokenWordColour = z.infer<typeof SpokenWordColour>;

export const WORD_ACTIONS = ["off", "popup", "details", "cycle", "save", "known"] as const;

export const WordAction = z.enum(WORD_ACTIONS);

export type WordAction = z.infer<typeof WordAction>;

export const HOVER_ACTIONS = ["off", "popup", "details"] as const;

export const HoverAction = z.enum(HOVER_ACTIONS);

export type HoverAction = z.infer<typeof HoverAction>;

export const WordGestures = z.object({
  hover: HoverAction,
  click: WordAction,
  right_click: WordAction,
  shift_click: WordAction,
});

export type WordGestures = z.infer<typeof WordGestures>;

export const ReadAlongStyle = z.enum(["underline", "highlighter", "fill", "focus"]);

export type ReadAlongStyle = z.infer<typeof ReadAlongStyle>;

export const WordColourMode = z.enum(["background", "text"]);

export type WordColourMode = z.infer<typeof WordColourMode>;

export const StatusColour = z.object({
  on: z.boolean(),
  swatch: WordSwatch,
});

export type StatusColour = z.infer<typeof StatusColour>;

export const WordColours = z.object({
  mode: WordColourMode,
  unknown: StatusColour,
  learning: StatusColour,
  known: StatusColour,
  ignored: StatusColour,
});

export type WordColours = z.infer<typeof WordColours>;

export const LineEnd = z.enum(["continue", "pause", "repeat"]);

export type LineEnd = z.infer<typeof LineEnd>;

export const TranscriptSize = z.enum(["s", "m", "l"]);

export type TranscriptSize = z.infer<typeof TranscriptSize>;

export const SUBTITLE_FONTS = ["onest", "inter", "lexend"] as const;

export const SubtitleFont = z.enum(SUBTITLE_FONTS);

export type SubtitleFont = z.infer<typeof SubtitleFont>;

export const SubtitleOutline = z.enum(["none", "shadow", "outline"]);

export type SubtitleOutline = z.infer<typeof SubtitleOutline>;

export const SUBTITLE_SIZE = { min: 12, max: 64 } as const;

export const SUBTITLE_SWATCHES = [
  "white", "ivory", "mist", "smoke",
  "black", "charcoal", "navy", "cocoa",
  ...WORD_SWATCHES,
] as const;

export const SubtitleSwatch = z.enum(SUBTITLE_SWATCHES);

export type SubtitleSwatch = z.infer<typeof SubtitleSwatch>;

export const LIGHT_INK_SWATCHES = [
  "white", "ivory", "mist", "smoke",
  ...WORD_SWATCHES.filter(isLightWordSwatch),
] as const;

export const DARK_INK_SWATCHES = [
  "black", "charcoal", "navy", "cocoa",
  ...DARK_WORD_SWATCHES,
] as const;

export const LightInk = z.enum(LIGHT_INK_SWATCHES);

export const DarkInk = z.enum(DARK_INK_SWATCHES);

const SubtitleSize = z.number().int().min(SUBTITLE_SIZE.min).max(SUBTITLE_SIZE.max);

const Opacity = z.number().int().min(0).max(100);

export const TrackStyle = z.object({
  size: SubtitleSize,
  font: SubtitleFont,
  bold: z.boolean(),
  colour: SubtitleSwatch,
  background: SubtitleSwatch,
  background_opacity: Opacity,
  outline: SubtitleOutline,
  outline_colour: SubtitleSwatch,
  outline_opacity: Opacity,
});

export type TrackStyle = z.infer<typeof TrackStyle>;

export const OriginalTrackStyle = TrackStyle.extend({
  word_ink_light: LightInk,
  word_ink_dark: DarkInk,
});

export type OriginalTrackStyle = z.infer<typeof OriginalTrackStyle>;

export const SubtitleStyle = z.object({
  original: OriginalTrackStyle,
  translation: TrackStyle,
});

export type SubtitleStyle = z.infer<typeof SubtitleStyle>;

export const UserPreferences = z.object({
  subtitle_visibility: SubtitleVisibility,
  word_colours: WordColours,
  mark_spoken_word: z.boolean(),
  hover_translation: z.boolean(),
  spoken_word_colour: SpokenWordColour,
  read_along_style: ReadAlongStyle,
  line_end: LineEnd,
  subtitle_style: SubtitleStyle,
  transcript_size: TranscriptSize,
  pause_while_reading: z.boolean(),
  resume_on_leave: z.boolean(),
  hide_controls_when_idle: z.boolean(),
  word_gestures: WordGestures,
  card_layout: CardLayout,
});

export type UserPreferences = z.infer<typeof UserPreferences>;

export const DEFAULT_PREFERENCES: UserPreferences = {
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
  subtitle_style: {
    original: {
      size: 28,
      font: "onest",
      bold: true,
      colour: "white",
      background: "black",
      background_opacity: 78,
      outline: "none",
      outline_colour: "black",
      outline_opacity: 85,
      word_ink_light: "white",
      word_ink_dark: "black",
    },
    translation: {
      size: 19,
      font: "onest",
      bold: false,
      colour: "mist",
      background: "black",
      background_opacity: 60,
      outline: "none",
      outline_colour: "black",
      outline_opacity: 85,
    },
  },
  transcript_size: "m",
  pause_while_reading: true,
  resume_on_leave: true,
  hide_controls_when_idle: false,
  word_gestures: { hover: "off", click: "popup", right_click: "cycle", shift_click: "save" },
  card_layout: DEFAULT_CARD_LAYOUT,
};

export const getPreferencesRoute = defineRoute({
  method: "GET",
  path: "/api/preferences",
  response: UserPreferences,
});

const nonEmpty = (value: object) => Object.keys(value).length > 0;

const trackStyleChange = {
  size: SubtitleSize.optional(),
  font: SubtitleFont.optional(),
  bold: z.boolean().optional(),
  colour: SubtitleSwatch.optional(),
  background: SubtitleSwatch.optional(),
  background_opacity: Opacity.optional(),
  outline: SubtitleOutline.optional(),
  outline_colour: SubtitleSwatch.optional(),
  outline_opacity: Opacity.optional(),
};

const TrackStyleChange = z
  .strictObject(trackStyleChange)
  .refine(nonEmpty, { message: "Change at least one style field" });

export type TrackStyleChange = z.infer<typeof TrackStyleChange>;

const OriginalTrackStyleChange = z
  .strictObject({ ...trackStyleChange, word_ink_light: LightInk.optional(), word_ink_dark: DarkInk.optional() })
  .refine(nonEmpty, { message: "Change at least one style field" });

export type OriginalTrackStyleChange = z.infer<typeof OriginalTrackStyleChange>;

const StatusColourChange = z
  .strictObject({ on: z.boolean().optional(), swatch: WordSwatch.optional() })
  .refine(nonEmpty, { message: "Set on or swatch" });

export const PreferencesChange = z
  .strictObject({
    subtitle_visibility: z
      .strictObject({
        original: TrackVisibility.optional(),
        translation: TrackVisibility.optional(),
      })
      .refine(nonEmpty, { message: "Set at least one track" })
      .optional(),
    word_colours: z
      .strictObject({
        mode: WordColourMode.optional(),
        unknown: StatusColourChange.optional(),
        learning: StatusColourChange.optional(),
        known: StatusColourChange.optional(),
        ignored: StatusColourChange.optional(),
      })
      .refine(nonEmpty, { message: "Set at least one word colour" })
      .optional(),
    mark_spoken_word: z.boolean().optional(),
    hover_translation: z.boolean().optional(),
    spoken_word_colour: SpokenWordColour.optional(),
    read_along_style: ReadAlongStyle.optional(),
    line_end: LineEnd.optional(),
    subtitle_style: z
      .strictObject({
        original: OriginalTrackStyleChange.optional(),
        translation: TrackStyleChange.optional(),
      })
      .refine(nonEmpty, { message: "Set at least one track" })
      .optional(),
    transcript_size: TranscriptSize.optional(),
    pause_while_reading: z.boolean().optional(),
    resume_on_leave: z.boolean().optional(),
    hide_controls_when_idle: z.boolean().optional(),
    word_gestures: z
      .strictObject({
        hover: HoverAction.optional(),
        click: WordAction.optional(),
        right_click: WordAction.optional(),
        shift_click: WordAction.optional(),
      })
      .refine(nonEmpty, { message: "Set at least one gesture" })
      .optional(),
    card_layout: CardLayout.optional(),
  })
  .refine(nonEmpty, { message: "Change at least one setting" });

export type PreferencesChange = z.infer<typeof PreferencesChange>;

export const updatePreferencesRoute = defineRoute({
  method: "PATCH",
  path: "/api/preferences",
  body: PreferencesChange,
  response: UserPreferences,
});

const COLOURED = ["unknown", "learning", "known", "ignored"] as const;

export function mergePreferences(current: UserPreferences, change: PreferencesChange): UserPreferences {
  const colours = change.word_colours ?? {};
  const word_colours = { ...current.word_colours, ...(colours.mode && { mode: colours.mode }) };
  for (const status of COLOURED) {
    const next = colours[status];
    if (next) word_colours[status] = { ...current.word_colours[status], ...next };
  }
  return {
    subtitle_visibility: { ...current.subtitle_visibility, ...change.subtitle_visibility },
    word_colours,
    mark_spoken_word: change.mark_spoken_word ?? current.mark_spoken_word,
    hover_translation: change.hover_translation ?? current.hover_translation,
    spoken_word_colour: change.spoken_word_colour ?? current.spoken_word_colour,
    read_along_style: change.read_along_style ?? current.read_along_style,
    line_end: change.line_end ?? current.line_end,
    subtitle_style: {
      original: { ...current.subtitle_style.original, ...change.subtitle_style?.original },
      translation: { ...current.subtitle_style.translation, ...change.subtitle_style?.translation },
    },
    transcript_size: change.transcript_size ?? current.transcript_size,
    pause_while_reading: change.pause_while_reading ?? current.pause_while_reading,
    resume_on_leave: change.resume_on_leave ?? current.resume_on_leave,
    hide_controls_when_idle: change.hide_controls_when_idle ?? current.hide_controls_when_idle,
    word_gestures: { ...current.word_gestures, ...change.word_gestures },
    card_layout: change.card_layout ?? current.card_layout,
  };
}
