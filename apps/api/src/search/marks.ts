import type { SearchClipWord, TextRange } from "@linguastream/contracts";
import { isCountedWord } from "../processing/index/lemma-counts";
import type { StoredWord } from "../processing/analyse/analyse";
import { MARK_END, MARK_START } from "./search.sql";

const EDGES = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;

export function headlineMarks(headline: string): TextRange[] {
  const marks: TextRange[] = [];
  let plain = 0;
  let start: number | null = null;
  for (const char of headline) {
    if (char === MARK_START) start = plain;
    else if (char === MARK_END) {
      if (start !== null && plain > start) marks.push({ start, end: plain });
      start = null;
    } else plain += char.length;
  }
  return marks;
}

export function wordMarks(text: string, words: readonly StoredWord[], lemmas: ReadonlySet<string>): TextRange[] {
  const marks: TextRange[] = [];
  let cursor = 0;
  for (const word of words) {
    const at = text.indexOf(word.text, cursor);
    if (at < 0) continue;
    cursor = at + word.text.length;
    if (!word.lemma || !lemmas.has(word.lemma)) continue;
    const [, before = "", core = ""] = EDGES.exec(word.text) ?? [];
    if (core) marks.push({ start: at + before.length, end: at + before.length + core.length });
  }
  return marks;
}

export function exactMarks(text: string, query: string): TextRange[] {
  const words = query.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return [];
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[^\\p{L}\\p{N}]+")}(?![\\p{L}\\p{N}])`, "giu");
  return [...text.matchAll(pattern)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}

export function clipWords(
  text: string,
  words: readonly StoredWord[],
  marks: readonly TextRange[],
  saved: ReadonlySet<string>,
): SearchClipWord[] {
  const out: SearchClipWord[] = [];
  let cursor = 0;
  for (const word of words) {
    const at = text.indexOf(word.text, cursor);
    if (at < 0) continue;
    cursor = at + word.text.length;
    if (!isCountedWord(word)) continue;
    const [, before = "", core = ""] = EDGES.exec(word.text) ?? [];
    const start = at + before.length;
    const end = start + core.length;
    out.push({
      i: word.i,
      text: core || word.text,
      lemma: word.lemma,
      matched: marks.some((m) => m.start < end && m.end > start),
      saved: saved.has(word.lemma),
    });
  }
  return out;
}
