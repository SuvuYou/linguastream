import type { TextRange } from "@linguastream/contracts";

export interface AnkiNote {
  word: string;
  meaning: string | null;
  sentence: { text: string; marks: TextRange[]; translation: string | null; videoTitle: string; youtubeVideoId: string; startMs: number } | null;
}

const flat = (text: string) => text.replace(/[\t\r\n]/g, " ");

const escapeHtml = (text: string) =>
  flat(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function marked(text: string, marks: readonly TextRange[]): string {
  let out = "";
  let cursor = 0;
  for (const { start, end } of marks) {
    out += escapeHtml(text.slice(cursor, start)) + "<b>" + escapeHtml(text.slice(start, end)) + "</b>";
    cursor = end;
  }
  return out + escapeHtml(text.slice(cursor));
}

function clock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function back(note: AnkiNote): string {
  const parts: string[] = [];
  if (note.meaning) parts.push(escapeHtml(note.meaning.trim()));
  const s = note.sentence;
  if (s) {
    parts.push(marked(s.text, s.marks));
    if (s.translation) parts.push(`<i>${escapeHtml(s.translation)}</i>`);
    const url = `https://www.youtube.com/watch?v=${encodeURIComponent(s.youtubeVideoId)}&amp;t=${Math.floor(s.startMs / 1000)}s`;
    parts.push(`<a href="${url}">${escapeHtml(s.videoTitle)} · ${clock(s.startMs)}</a>`);
  }
  return parts.join("<br><br>");
}

export function ankiFile(notes: readonly AnkiNote[]): string {
  const header = ["#separator:tab", "#html:true", "#tags column:3"];
  const rows = notes.map((note) => [escapeHtml(note.word.trim()), back(note), "linguastream"].join("\t"));
  return [...header, ...rows].join("\n") + "\n";
}
