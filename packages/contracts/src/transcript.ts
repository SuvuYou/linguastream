import { z } from "zod";
import { CaptureCreated } from "./captures.js";
import { defineRoute } from "./route.js";

export const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const MAX_TRANSCRIPT_CHARS = 500_000;
export const LAST_LINE_MS = 5_000;

const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);

/** The video ID in a YouTube link (watch, youtu.be, shorts, embed, live) or a bare ID. */
export function youtubeVideoIdFromLink(input: string): string | null {
  const text = input.trim();
  if (YOUTUBE_VIDEO_ID.test(text)) return text;
  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.split("/")[1] ?? null;
  else if (YOUTUBE_HOSTS.has(host)) {
    const [first, second] = url.pathname.split("/").slice(1);
    id = first === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live", "v"].includes(first ?? "") ? (second ?? null) : null;
  }
  return id && YOUTUBE_VIDEO_ID.test(id) ? id : null;
}

export interface TranscriptLine {
  start_ms: number;
  text: string;
}

export type TranscriptParse = { ok: true; lines: TranscriptLine[] } | { ok: false; error: "empty" | "no-times" };

const TIME = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/;
const LEADING_TIME = /^((?:\d{1,2}:)?\d{1,2}:\d{2})\s*(.*)$/;

/** Unit words in the spoken time YouTube copies with each line ("1 Minute, 5 Sekunden"), as YouTube writes them. */
const UNITS = [
  "second", "seconds", "minute", "minutes", "hour", "hours",
  "Sekunde", "Sekunden", "Minute", "Minuten", "Stunde", "Stunden",
  "seconde", "secondes", "heure", "heures",
  "segundo", "segundos", "minuto", "minutos", "hora", "horas",
  "secondo", "secondi", "minuti", "ora", "ore",
  "seconden", "minuut", "minuten", "uur",
  "sekunda", "sekundy", "sekund", "minuta", "minuty", "minut", "godzina", "godziny", "godzin",
  "секунда", "секунды", "секунд", "минута", "минуты", "минут", "час", "часа", "часов",
  "секунди", "хвилина", "хвилини", "хвилин", "година", "години", "годин",
];
const SHORTEST_FIRST = [...new Set(UNITS)].sort((x, y) => x.length - y.length);
const LONGEST_FIRST = [...SHORTEST_FIRST].reverse();
const JOINER = /^(?:,\s*|\s+(?:and|und|et|y|e|en|i|и|і)\s+)(?=\d)/;

/** Removes the spoken form of `ms` from the start of `text`, only when its numbers match the time. */
function withoutSpokenTime(text: string, ms: number): string {
  const total = Math.round(ms / 1000);
  const parts = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60].filter((n) => n > 0);
  const expected = parts.length ? parts : [0];
  let rest = text;
  const numbers: number[] = [];
  for (;;) {
    const number = /^(\d+)\s*/.exec(rest);
    if (!number) break;
    const after = rest.slice(number[0].length);
    const n = Number(number[1]);
    const unit = (n === 1 ? SHORTEST_FIRST : LONGEST_FIRST).find((u) => after.startsWith(u));
    if (!unit) break;
    numbers.push(n);
    rest = after.slice(unit.length);
    const joiner = JOINER.exec(rest);
    if (!joiner) break;
    rest = rest.slice(joiner[0].length);
  }
  const matches = numbers.length === expected.length && numbers.every((n, i) => n === expected[i]);
  return (matches ? rest : text).trim();
}

function timeMs(time: string): number | null {
  const match = TIME.exec(time);
  if (!match) return null;
  const [, hours, minutes, seconds] = match;
  if (Number(seconds) >= 60 || (hours !== undefined && Number(minutes) >= 60)) return null;
  return ((Number(hours ?? 0) * 60 + Number(minutes)) * 60 + Number(seconds)) * 1000;
}

/**
 * Text copied from YouTube's transcript panel. Each line is a time, optionally the same time spoken
 * ("4 Sekunden"), then the text, on one line ("0:044 SekundenHallo") or over several. Other lines are skipped.
 */
export function parseYoutubeTranscript(text: string): TranscriptParse {
  const lines: TranscriptLine[] = [];
  let waiting: number | null = null;
  let sawTime = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const leading = LEADING_TIME.exec(line);
    const ms = leading ? timeMs(leading[1]!) : null;
    if (leading && ms !== null) {
      sawTime = true;
      const rest = withoutSpokenTime(leading[2]!, ms).replace(/\s+/g, " ");
      if (rest) {
        lines.push({ start_ms: ms, text: rest });
        waiting = null;
      } else waiting = ms;
      continue;
    }
    if (waiting === null) continue;
    const rest = withoutSpokenTime(line, waiting).replace(/\s+/g, " ");
    if (!rest) continue;
    lines.push({ start_ms: waiting, text: rest });
    waiting = null;
  }
  if (!sawTime) return { ok: false, error: text.trim() ? "no-times" : "empty" };
  if (lines.length === 0) return { ok: false, error: "empty" };
  return { ok: true, lines: lines.sort((a, b) => a.start_ms - b.start_ms) };
}

/** json3 for the pipeline: each line ends where the next starts; the last after LAST_LINE_MS, or at the video's end if sooner. */
export function transcriptToJson3(lines: readonly TranscriptLine[], durationMs?: number): string {
  const events = lines.map((line, i) => {
    const next = lines[i + 1];
    const end = next ? next.start_ms : Math.min(line.start_ms + LAST_LINE_MS, durationMs && durationMs > line.start_ms ? durationMs : Infinity);
    return { tStartMs: line.start_ms, dDurationMs: Math.max(end - line.start_ms, 1), segs: [{ utf8: line.text }] };
  });
  return JSON.stringify({ events });
}

export const addTranscriptRoute = defineRoute({
  method: "POST",
  path: "/api/videos/transcript",
  body: z.object({
    video: z.object({
      youtube_video_id: z.string().regex(YOUTUBE_VIDEO_ID),
      title: z.string().trim().min(1).max(300),
      channel_name: z.string().max(200).optional(),
      duration_ms: z.number().int().min(0).max(24 * 60 * 60 * 1000).optional(),
    }),
    text: z.string().min(1).max(MAX_TRANSCRIPT_CHARS),
  }),
  response: CaptureCreated,
});
