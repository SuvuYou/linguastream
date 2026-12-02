import { SEARCH_PAGE_SIZE, type Line, type SearchClip, type SearchMatch, type SearchPage, type TextRange } from "@linguastream/contracts";
import { mockVideos } from "./watch";
import { lemmaOf, mockSavedHere } from "./words";

const bare = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

function ranges(text: string, words: readonly string[]): TextRange[] {
  const out: TextRange[] = [];
  const lower = text.toLowerCase();
  for (const word of words) {
    let at = lower.indexOf(word.toLowerCase());
    while (at >= 0) {
      out.push({ start: at, end: at + word.length });
      at = lower.indexOf(word.toLowerCase(), at + word.length);
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

function clip(videoId: string, line: Line, match: SearchMatch, marks: TextRange[]): SearchClip {
  const { video } = mockVideos[videoId]!;
  let cursor = 0;
  const words = line.words.flatMap((w) => {
    const at = line.text.indexOf(w.text, cursor);
    cursor = at + w.text.length;
    const text = bare(w.text);
    if (!w.lemma || !text) return [];
    const start = at + w.text.indexOf(text);
    const matched = marks.some((m) => m.start < start + text.length && m.end > start);
    return [{ i: w.i, text, lemma: w.lemma, matched, saved: mockSavedHere(w.lemma, videoId, line.index) }];
  });
  return {
    video_id: video.id,
    youtube_video_id: video.youtube_video_id,
    video_title: video.title,
    line_index: line.index,
    start_ms: line.start_ms,
    end_ms: line.end_ms,
    text: line.text,
    translation: line.translation,
    match,
    marks,
    words: [...words.filter((w) => w.matched), ...words.filter((w) => !w.matched)],
    word_i: match === "word" ? (words.find((w) => w.matched)?.i ?? null) : null,
  };
}

function exactRanges(text: string, query: string): TextRange[] {
  const words = query.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return [];
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[^\\p{L}\\p{N}]+")}(?![\\p{L}\\p{N}])`, "giu");
  return [...text.matchAll(pattern)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
}

export function mockSearch(query: string, page: number, exact = false): SearchPage {
  const terms = query.split(/\s+/).filter(Boolean);
  const lemma = terms.length === 1 ? (lemmaOf(terms[0]!) ?? terms[0]!) : null;
  const hits: SearchClip[] = [];
  const forms = new Set<string>();
  for (const [videoId, { lines }] of Object.entries(mockVideos)) {
    for (const line of lines) {
      if (exact) {
        if (lemma) line.words.filter((w) => w.lemma === lemma).forEach((w) => forms.add(bare(w.text)));
        const marks = exactRanges(line.text, query);
        if (marks.length > 0) hits.push(clip(videoId, line, lemma ? "word" : "phrase", marks));
        continue;
      }
      if (lemma) {
        const words = line.words.filter((w) => w.lemma === lemma);
        if (words.length > 0) {
          words.forEach((w) => forms.add(bare(w.text)));
          hits.push(clip(videoId, line, "word", ranges(line.text, words.map((w) => bare(w.text)))));
          continue;
        }
      } else if (line.text.toLowerCase().includes(query.toLowerCase())) {
        hits.push(clip(videoId, line, "phrase", ranges(line.text, [query])));
        continue;
      } else if (terms.every((t) => line.text.toLowerCase().includes(t.toLowerCase()))) {
        hits.push(clip(videoId, line, "words", ranges(line.text, terms)));
        continue;
      }
      if (line.translation && terms.every((t) => line.translation!.toLowerCase().includes(t.toLowerCase())))
        hits.push({ ...clip(videoId, line, "translation", []), marks: ranges(line.translation, terms) });
    }
  }
  const order: SearchMatch[] = ["word", "phrase", "words", "translation"];
  hits.sort((a, b) => order.indexOf(a.match) - order.indexOf(b.match));
  return {
    query,
    word:
      lemma && forms.size > 0 && page === 0
        ? { lemma, pos: null, gloss: null, gloss_language: null, status: "unknown", forms: [...forms].slice(0, 8) }
        : null,
    items: hits.slice(page * SEARCH_PAGE_SIZE, (page + 1) * SEARCH_PAGE_SIZE),
    page,
    page_size: SEARCH_PAGE_SIZE,
    total: hits.length,
  };
}
