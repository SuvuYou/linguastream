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

export const UserPreferences = z.object({
  subtitle_visibility: SubtitleVisibility,
  word_colours: WordColours,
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
  };
}
