import {
  cardLayoutOf,
  DEFAULT_PREFERENCES,
  HoverAction,
  WordAction,
  LineEnd,
  mergePreferences,
  ReadAlongStyle,
  SpokenWordColour,
  DarkInk,
  LightInk,
  TrackStyle,
  TrackVisibility,
  TranscriptSize,
  WordColourMode,
  WordSwatch,
  type OriginalTrackStyle,
  type StatusColour,
  type UserPreferences,
  type WordColours,
  type WordGestures,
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

function wordGestures(value: unknown): WordGestures {
  const raw = objectOf(value);
  const defaults = DEFAULT_PREFERENCES.word_gestures;
  return {
    hover: pick(HoverAction, raw.hover, defaults.hover),
    click: pick(WordAction, raw.click, defaults.click),
    right_click: pick(WordAction, raw.right_click, defaults.right_click),
    shift_click: pick(WordAction, raw.shift_click, defaults.shift_click),
  };
}

function originalStyle(value: unknown): OriginalTrackStyle {
  const raw = objectOf(value);
  const defaults = DEFAULT_PREFERENCES.subtitle_style.original;
  return {
    ...pick(TrackStyle, raw, defaults),
    word_ink_light: pick(LightInk, raw.word_ink_light, defaults.word_ink_light),
    word_ink_dark: pick(DarkInk, raw.word_ink_dark, defaults.word_ink_dark),
  };
}

export function preferencesOf(stored: unknown): UserPreferences {
  const raw = objectOf(stored);
  const visibility = objectOf(raw.subtitle_visibility);
  const defaults = DEFAULT_PREFERENCES.subtitle_visibility;
  const style = objectOf(raw.subtitle_style);
  return {
    subtitle_visibility: {
      original: pick(TrackVisibility, visibility.original, defaults.original),
      translation: pick(TrackVisibility, visibility.translation, defaults.translation),
    },
    word_colours: wordColours(raw.word_colours),
    mark_spoken_word:
      typeof raw.mark_spoken_word === "boolean" ? raw.mark_spoken_word : DEFAULT_PREFERENCES.mark_spoken_word,
    hover_translation:
      typeof raw.hover_translation === "boolean" ? raw.hover_translation : DEFAULT_PREFERENCES.hover_translation,
    spoken_word_colour: pick(SpokenWordColour, raw.spoken_word_colour, DEFAULT_PREFERENCES.spoken_word_colour),
    read_along_style: pick(ReadAlongStyle, raw.read_along_style, DEFAULT_PREFERENCES.read_along_style),
    line_end: pick(LineEnd, raw.line_end, DEFAULT_PREFERENCES.line_end),
    subtitle_style: {
      original: originalStyle(style.original),
      translation: pick(TrackStyle, style.translation, DEFAULT_PREFERENCES.subtitle_style.translation),
    },
    transcript_size: pick(TranscriptSize, raw.transcript_size, DEFAULT_PREFERENCES.transcript_size),
    pause_while_reading:
      typeof raw.pause_while_reading === "boolean" ? raw.pause_while_reading : DEFAULT_PREFERENCES.pause_while_reading,
    resume_on_leave:
      typeof raw.resume_on_leave === "boolean" ? raw.resume_on_leave : DEFAULT_PREFERENCES.resume_on_leave,
    hide_controls_when_idle:
      typeof raw.hide_controls_when_idle === "boolean"
        ? raw.hide_controls_when_idle
        : DEFAULT_PREFERENCES.hide_controls_when_idle,
    word_gestures: wordGestures(raw.word_gestures),
    card_layout: cardLayoutOf(raw.card_layout) ?? DEFAULT_PREFERENCES.card_layout,
  };
}

export const applyChange = mergePreferences;
