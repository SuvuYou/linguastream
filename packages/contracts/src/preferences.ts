import { z } from "zod";
import { defineRoute } from "./route.js";

export const TrackVisibility = z.enum(["show", "blur", "hide"]);

export type TrackVisibility = z.infer<typeof TrackVisibility>;

export const SubtitleVisibility = z.object({
  original: TrackVisibility,
  translation: TrackVisibility,
});

export type SubtitleVisibility = z.infer<typeof SubtitleVisibility>;

export const WORD_SWATCHES = [
  "coral", "salmon", "tomato",
  "peach", "apricot", "tangerine",
  "butter", "sunflower", "gold",
  "lime", "chartreuse", "leaf",
  "mint", "jade", "emerald",
  "seafoam", "aqua", "teal",
  "lavender", "iris", "violet",
  "orchid", "mauve", "amethyst",
  "rose", "pink", "fuchsia",
  "stone", "silver", "slate",
] as const;

export const WordSwatch = z.enum(WORD_SWATCHES);

export type WordSwatch = z.infer<typeof WordSwatch>;

export const SpokenWordColour = z.enum(["accent", ...WORD_SWATCHES]);

export type SpokenWordColour = z.infer<typeof SpokenWordColour>;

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

export const UserPreferences = z.object({
  subtitle_visibility: SubtitleVisibility,
  word_colours: WordColours,
  mark_spoken_word: z.boolean(),
  spoken_word_colour: SpokenWordColour,
  line_end: LineEnd,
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
  spoken_word_colour: "accent",
  line_end: "continue",
};

export const getPreferencesRoute = defineRoute({
  method: "GET",
  path: "/api/preferences",
  response: UserPreferences,
});

const nonEmpty = (value: object) => Object.keys(value).length > 0;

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
    spoken_word_colour: SpokenWordColour.optional(),
    line_end: LineEnd.optional(),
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
    spoken_word_colour: change.spoken_word_colour ?? current.spoken_word_colour,
    line_end: change.line_end ?? current.line_end,
  };
}
