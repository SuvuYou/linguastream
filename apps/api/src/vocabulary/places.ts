import { CONNECTION_LINES, connectionWords } from "./connection-words";
import {
  SensePick,
  SenseTranslation,
  type PersonalMeaning,
  type ReviewConnection,
  type SenseRef,
} from "@linguastream/contracts";
import { vocabularyLemma } from "../processing/index/lemma-counts";

export const PLACE_SELECT = {
  id: true,
  videoId: true,
  youtubeVideoId: true,
  videoTitle: true,
  startMs: true,
  endMs: true,
  sentence: true,
  translation: true,
  pos: true,
  meaning: true,
  ...CONNECTION_LINES,
} as const;

export interface PlaceRow {
  id: string;
  videoId: string | null;
  youtubeVideoId: string;
  videoTitle: string;
  startMs: number;
  endMs: number;
  sentence: string;
  translation: string | null;
  pos: string | null;
  meaning: unknown;
  line: { words: unknown } | null;
  nextLine?: { words: unknown } | null;
}

export function toPlace(row: PlaceRow, lemma: string): ReviewConnection {
  const words = connectionWords(row, { particles: true });
  return {
    id: row.id,
    video_id: row.videoId,
    youtube_video_id: row.youtubeVideoId,
    video_title: row.videoTitle,
    start_ms: row.startMs,
    end_ms: row.endMs,
    sentence: row.sentence,
    translation: row.translation,
    pos: row.pos,
    meaning: meaningOf(row.meaning),
    highlight: [...new Set(words.filter((w) => vocabularyLemma(w) === lemma).map((w) => w.text))],
  };
}

function meaningOf(value: unknown): ReviewConnection["meaning"] {
  const parsed = SensePick.safeParse(value);
  return parsed.success
    ? { entry_word: parsed.data.entry_word, entry_pos: parsed.data.entry_pos, sense_index: parsed.data.sense_index }
    : null;
}

export function senseTranslationsOf(value: unknown): SenseTranslation[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = SenseTranslation.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

export function sameSense(a: SenseRef, b: SenseRef): boolean {
  return a.entry_word === b.entry_word && a.entry_pos === b.entry_pos && a.sense_index === b.sense_index;
}

export function personalOf(word: {
  id: string;
  ownTranslation: string | null;
  senseTranslations: unknown;
  note: string | null;
}): PersonalMeaning {
  return {
    word_id: word.id,
    own_translation: word.ownTranslation,
    sense_translations: senseTranslationsOf(word.senseTranslations),
    note: word.note,
  };
}
