import { readFile, writeFile } from "node:fs/promises";
import type pg from "pg";
import { buildPhraseIndex, matchPhrase, type PhraseIndex, type PhraseLine, type PhraseMatch } from "./phrases.js";

export const PHRASE_SAMPLE_SIZE = 300;

export interface PhraseSampleLine {
  text: string;
  index: number;
  lines: PhraseLine[];
}

export function phrasesInLine(index: PhraseIndex, sample: PhraseSampleLine): PhraseMatch[] {
  const own = sample.lines.find((l) => l.index === sample.index);
  if (!own) return [];
  const found = new Map<string, PhraseMatch>();
  for (const word of own.words) {
    if (!word.lemma) continue;
    const match = matchPhrase(index, { line_index: sample.index, i: word.i }, sample.lines);
    if (match) found.set(`${match.text}|${match.words.map((w) => `${w.line_index}:${w.i}`).join(",")}`, match);
  }
  return [...found.values()];
}

export function renderPhraseSample(index: PhraseIndex, samples: readonly PhraseSampleLine[]): string {
  const out = [
    "# Verb phrase sample",
    "",
    "Tick `[x]` every phrase that is wrong for its line, then run `pnpm db:sample-phrases --score <this file>`.",
    "",
  ];
  let n = 0;
  for (const sample of samples) {
    const matches = phrasesInLine(index, sample);
    if (matches.length === 0) continue;
    n++;
    out.push(`## ${n}. ${sample.text}`, "", ...matches.map((m) => `- [ ] PHRASE ${m.text} (${m.words.map((w) => w.text).join(" … ")})`), "");
  }
  out.push(`Lines checked: ${samples.length}; lines with a phrase: ${n}.`, "");
  return out.join("\n");
}

export function scorePhraseSample(markdown: string): { phrases: number; wrong: number } {
  let phrases = 0;
  let wrong = 0;
  for (const match of markdown.matchAll(/^- \[( |x|X)\] PHRASE /gm)) {
    phrases++;
    if (match[1] !== " ") wrong++;
  }
  return { phrases, wrong };
}

type Row = { track_id: string; index: number; text: string; words: PhraseLine["words"] };

export async function samplePhraseLines(client: pg.Client, email: string, size = PHRASE_SAMPLE_SIZE): Promise<PhraseSampleLine[]> {
  const { rows } = await client.query<Row>(
    `SELECT l.track_id, l.index, l.text, l.words
       FROM lines l
       JOIN tracks t ON t.id = l.track_id
       JOIN videos v ON v.id = t.video_id
       JOIN users u ON u.id = v.user_id
      WHERE u.email = $1 AND t.status = 'ready' AND t.language = 'de'
      ORDER BY random()
      LIMIT $2`,
    [email, size],
  );
  if (rows.length === 0) return [];
  const { rows: around } = await client.query<Row>(
    `SELECT l.track_id, l.index, l.text, l.words
       FROM lines l
       JOIN unnest($1::uuid[], $2::int[]) AS s(track_id, index) ON s.track_id = l.track_id AND l.index BETWEEN s.index - 1 AND s.index + 1`,
    [rows.map((r) => r.track_id), rows.map((r) => r.index)],
  );
  return rows.map((row) => ({
    text: row.text,
    index: row.index,
    lines: around
      .filter((l) => l.track_id === row.track_id && Math.abs(l.index - row.index) <= 1)
      .map((l) => ({ index: l.index, words: l.words ?? [] })),
  }));
}

export async function loadPhraseIndex(client: pg.Client, language = "de"): Promise<PhraseIndex> {
  const { rows } = await client.query<{ word: string; gloss: string | null }>(
    `SELECT DISTINCT ON (word) word, senses->0->>'gloss' AS gloss
       FROM dictionary_entries
      WHERE language = $1 AND pos = 'verb' AND position(' ' in word) > 0
      ORDER BY word, id`,
    [language],
  );
  return buildPhraseIndex(rows.map((row) => ({ text: row.word, gloss: row.gloss })));
}

export async function writePhraseSample(client: pg.Client, email: string, file: string): Promise<number> {
  const [index, samples] = await Promise.all([loadPhraseIndex(client), samplePhraseLines(client, email)]);
  await writeFile(file, renderPhraseSample(index, samples));
  return samples.length;
}

export async function scorePhraseFile(file: string) {
  return scorePhraseSample(await readFile(file, "utf8"));
}
