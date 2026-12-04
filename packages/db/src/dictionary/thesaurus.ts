import type { Client } from "pg";
import { BATCH_ROWS } from "./import.js";
import { lines } from "./lines.js";

export interface ThesaurusTerm {
  word: string;
  tags: string[];
}

const LABELS: Record<string, string> = {
  "ugs.": "colloquial",
  "geh.": "formal",
  veraltet: "dated",
  derb: "vulgar",
  "fachspr.": "technical",
  regional: "regional",
};

export function parseThesaurusLine(line: string): ThesaurusTerm[] {
  const text = line.trim();
  if (!text || text.startsWith("#")) return [];
  const seen = new Set<string>();
  return text.split(";").flatMap((raw) => {
    const tags = [...raw.matchAll(/\(([^)]*)\)/g)]
      .flatMap((m) => m[1]!.split(",").map((label) => LABELS[label.trim()]))
      .filter((tag): tag is string => !!tag);
    const word = raw.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
    if (!word || seen.has(word)) return [];
    seen.add(word);
    return [{ word, tags: [...new Set(tags)] }];
  });
}

export interface ThesaurusStats {
  sets: number;
  terms: number;
  seconds: number;
}

async function insertTerms(client: Client, language: string, rows: (ThesaurusTerm & { synset: number })[]) {
  if (rows.length === 0) return;
  await client.query(
    `INSERT INTO thesaurus_terms (language, synset, word, word_lower, tags)
     SELECT $1, v.synset, v.word, lower(v.word), ARRAY(SELECT jsonb_array_elements_text(v.tags))
     FROM unnest($2::int[], $3::text[], $4::jsonb[]) AS v(synset, word, tags)`,
    [language, rows.map((r) => r.synset), rows.map((r) => r.word), rows.map((r) => JSON.stringify(r.tags))],
  );
}

export async function importThesaurus(client: Client, file: string, language = "de"): Promise<ThesaurusStats> {
  const started = Date.now();
  const stats: ThesaurusStats = { sets: 0, terms: 0, seconds: 0 };
  await client.query("BEGIN");
  try {
    await client.query("DELETE FROM thesaurus_terms WHERE language = $1", [language]);
    let batch: (ThesaurusTerm & { synset: number })[] = [];
    for await (const line of lines(file)) {
      const terms = parseThesaurusLine(line);
      if (terms.length < 2) continue;
      stats.sets++;
      batch.push(...terms.map((term) => ({ ...term, synset: stats.sets })));
      if (batch.length >= BATCH_ROWS) {
        await insertTerms(client, language, batch);
        stats.terms += batch.length;
        batch = [];
      }
    }
    await insertTerms(client, language, batch);
    stats.terms += batch.length;
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  }
  await client.query("ANALYZE thesaurus_terms");
  stats.seconds = Math.round((Date.now() - started) / 1000);
  return stats;
}
