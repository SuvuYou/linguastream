import { DEFAULT_PREFERENCES, TrackVisibility, type SubtitleVisibility, type UserPreferences } from "@linguastream/contracts";

export type PreferencesChange = { subtitle_visibility: Partial<SubtitleVisibility> };

function track(value: unknown, fallback: TrackVisibility): TrackVisibility {
  const parsed = TrackVisibility.safeParse(value);
  return parsed.success ? parsed.data : fallback;
}

export function preferencesOf(stored: unknown): UserPreferences {
  const raw = (stored && typeof stored === "object" ? stored : {}) as { subtitle_visibility?: Record<string, unknown> };
  const visibility = raw.subtitle_visibility ?? {};
  const defaults = DEFAULT_PREFERENCES.subtitle_visibility;
  return {
    subtitle_visibility: {
      original: track(visibility.original, defaults.original),
      translation: track(visibility.translation, defaults.translation),
    },
  };
}

export function applyChange(current: UserPreferences, change: PreferencesChange): UserPreferences {
  return { subtitle_visibility: { ...current.subtitle_visibility, ...change.subtitle_visibility } };
}
