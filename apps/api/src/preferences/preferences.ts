import {
  DEFAULT_PREFERENCES,
  LineEnd,
  mergePreferences,
  SpokenWordColour,
  TrackVisibility,
  WordColourMode,
  WordSwatch,
  type StatusColour,
  type UserPreferences,
  type WordColours,
} from "@linguastream/contracts";

function pick<T>(schema: { safeParse(value: unknown): { success: boolean; data?: T } }, value: unknown, fallback: T): T {
  const parsed = schema.safeParse(value);
  return parsed.success ? (parsed.data as T) : fallback;
}

type Raw = Record<string, unknown>;

const objectOf = (value: unknown): Raw => (value && typeof value === "object" ? (value as Raw) : {});

function statusColour(value: unknown, fallback: StatusColour): StatusColour {
  const raw = objectOf(value);
  return {
    on: typeof raw.on === "boolean" ? raw.on : fallback.on,
    swatch: pick(WordSwatch, raw.swatch, fallback.swatch),
  };
}

function wordColours(value: unknown): WordColours {
  const raw = objectOf(value);
  const defaults = DEFAULT_PREFERENCES.word_colours;
  return {
    mode: pick(WordColourMode, raw.mode, defaults.mode),
    unknown: statusColour(raw.unknown, defaults.unknown),
    learning: statusColour(raw.learning, defaults.learning),
    known: statusColour(raw.known, defaults.known),
    ignored: statusColour(raw.ignored, defaults.ignored),
  };
}

export function preferencesOf(stored: unknown): UserPreferences {
  const raw = objectOf(stored);
  const visibility = objectOf(raw.subtitle_visibility);
  const defaults = DEFAULT_PREFERENCES.subtitle_visibility;
  return {
    subtitle_visibility: {
      original: pick(TrackVisibility, visibility.original, defaults.original),
      translation: pick(TrackVisibility, visibility.translation, defaults.translation),
    },
    word_colours: wordColours(raw.word_colours),
    mark_spoken_word:
      typeof raw.mark_spoken_word === "boolean" ? raw.mark_spoken_word : DEFAULT_PREFERENCES.mark_spoken_word,
    spoken_word_colour: pick(SpokenWordColour, raw.spoken_word_colour, DEFAULT_PREFERENCES.spoken_word_colour),
    line_end: pick(LineEnd, raw.line_end, DEFAULT_PREFERENCES.line_end),
  };
}

export const applyChange = mergePreferences;
