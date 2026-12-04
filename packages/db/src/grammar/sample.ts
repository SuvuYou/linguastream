import { readFile, writeFile } from "node:fs/promises";
import type pg from "pg";
import { casePhrases, type AnalysedWord, type CasePhrase } from "./case-phrases.js";

export const SAMPLE_SIZE = 150;

export interface SampleLine {
  text: string;
  words: AnalysedWord[];
}

const LABEL = { Nom: "NOM", Acc: "AKK", Dat: "DAT", Gen: "GEN" } as const;

const describe = (phrase: CasePhrase) =>
  `${LABEL[phrase.case]} ${phrase.solid ? "solid" : "probably"} (${phrase.reason}): ${phrase.text}`;

export function renderSample(lines: readonly SampleLine[]): string {
  const out = [
    "# Grammar sample",
    "",
    "Tick `[x]` every phrase whose case is wrong, then run `pnpm db:sample-grammar --score <this file>`.",
    "",
  ];
  lines.forEach((line, k) => {
    const phrases = casePhrases(line.words);
    if (phrases.length === 0) return;
    out.push(`## ${k + 1}. ${line.text}`, "", ...phrases.map((p) => `- [ ] ${describe(p)}`), "");
  });
  return out.join("\n");
}

export interface SampleScore {
  phrases: number;
  wrong: number;
  byReason: Record<CasePhrase["reason"], { phrases: number; wrong: number }>;
}

export function scoreSample(markdown: string): SampleScore {
  const score: SampleScore = {
    phrases: 0,
    wrong: 0,
    byReason: { preposition: { phrases: 0, wrong: 0 }, form: { phrases: 0, wrong: 0 }, parser: { phrases: 0, wrong: 0 } },
  };
  for (const match of markdown.matchAll(/^- \[( |x|X)\] \w+ \w+ \((preposition|form|parser)\):/gm)) {
    const wrong = match[1] !== " ";
    const reason = match[2] as CasePhrase["reason"];
    score.phrases += 1;
    score.wrong += Number(wrong);
    score.byReason[reason].phrases += 1;
    score.byReason[reason].wrong += Number(wrong);
  }
  return score;
}

export async function sampleLines(client: pg.Client, email: string, size = SAMPLE_SIZE): Promise<SampleLine[]> {
  const { rows } = await client.query<{ text: string; words: AnalysedWord[] }>(
    `SELECT l.text, l.words
       FROM lines l
       JOIN tracks t ON t.id = l.track_id
       JOIN videos v ON v.id = t.video_id
       JOIN users u ON u.id = v.user_id
      WHERE u.email = $1 AND t.status = 'ready' AND t.language = 'de'
      ORDER BY random()
      LIMIT $2`,
    [email, size],
  );
  return rows;
}

export async function writeSample(client: pg.Client, email: string, file: string): Promise<number> {
  const lines = await sampleLines(client, email);
  await writeFile(file, renderSample(lines));
  return lines.length;
}

export async function scoreFile(file: string): Promise<SampleScore> {
  return scoreSample(await readFile(file, "utf8"));
}
