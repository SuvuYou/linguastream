export interface PhraseEntry {
  text: string;
  gloss: string | null;
}

export interface PhraseWord {
  i: number;
  text: string;
  lemma?: string | null;
  pos?: string | null;
}

export interface PhraseLine {
  index: number;
  words: readonly PhraseWord[];
}

export interface PhraseMatch {
  text: string;
  gloss: string | null;
  words: { line_index: number; i: number; text: string }[];
}

interface ParsedPhrase {
  entry: PhraseEntry;
  parts: string[];
  verb: string;
}

export interface PhraseIndex {
  byPart: Map<string, ParsedPhrase[]>;
}

const SLOTS = new Set(["sich", "etwas", "etw.", "jemand", "jemanden", "jemandem", "jemandes", "jmd.", "jmdm.", "jmdn.", "…", "...", "irgendwo", "irgendwie"]);
const ARTICLES = new Set(["der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "eines"]);
const CONTRACTIONS: Record<string, string[]> = {
  zur: ["zu", "der"],
  zum: ["zu", "dem"],
  im: ["in", "dem"],
  am: ["an", "dem"],
  ins: ["in", "das"],
  ans: ["an", "das"],
  beim: ["bei", "dem"],
  vom: ["von", "dem"],
  aufs: ["auf", "das"],
  durchs: ["durch", "das"],
  fürs: ["für", "das"],
  ums: ["um", "das"],
};
const VERBS = new Set(["VERB", "AUX"]);

const clean = (text: string) => text.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}.…]+$/gu, "");

function expand(token: string): string[] {
  return CONTRACTIONS[token] ?? [token];
}

export function buildPhraseIndex(entries: readonly PhraseEntry[]): PhraseIndex {
  const byPart = new Map<string, ParsedPhrase[]>();
  for (const entry of entries) {
    const tokens = entry.text.split(/\s+/).map(clean).filter(Boolean).flatMap(expand);
    const parts = tokens.filter((t) => !SLOTS.has(t) && !ARTICLES.has(t));
    const verb = parts.at(-1);
    if (!verb || parts.length < 2 || !/(e?n|ern|eln)$/.test(verb)) continue;
    const parsed = { entry, parts, verb };
    for (const part of new Set(parts)) {
      const list = byPart.get(part) ?? [];
      list.push(parsed);
      byPart.set(part, list);
    }
  }
  return { byPart };
}

interface Located {
  line_index: number;
  word: PhraseWord;
  keys: string[];
}

function keysOf(word: PhraseWord): string[] {
  const text = clean(word.text);
  const lemma = word.lemma ? clean(word.lemma) : null;
  return [...new Set([...expand(text), ...(lemma ? [lemma] : [])])];
}

export function matchPhrase(index: PhraseIndex, clicked: { line_index: number; i: number }, lines: readonly PhraseLine[]): PhraseMatch | null {
  const located: Located[] = lines.flatMap((line) => line.words.map((word) => ({ line_index: line.index, word, keys: keysOf(word) })));
  const target = located.find((l) => l.line_index === clicked.line_index && l.word.i === clicked.i);
  if (!target) return null;
  const candidates = new Set(target.keys.flatMap((key) => index.byPart.get(key) ?? []));
  let best: { phrase: ParsedPhrase; used: Located[] } | null = null;
  for (const phrase of candidates) {
    const used: Located[] = [];
    let ok = true;
    for (const part of phrase.parts) {
      const isVerb = part === phrase.verb;
      const pool = [target, ...located.filter((l) => l !== target)];
      const found = pool.find(
        (l) =>
          !used.includes(l) &&
          (isVerb ? VERBS.has(l.word.pos ?? "") && clean(l.word.lemma ?? "") === part : l.keys.includes(part)),
      );
      if (!found) {
        ok = false;
        break;
      }
      used.push(found);
    }
    if (!ok || !used.includes(target)) continue;
    if (
      !best ||
      used.length > best.used.length ||
      (used.length === best.used.length && phrase.entry.text.length > best.phrase.entry.text.length) ||
      (used.length === best.used.length && phrase.entry.text.length === best.phrase.entry.text.length && phrase.entry.text < best.phrase.entry.text)
    )
      best = { phrase, used };
  }
  if (!best) return null;
  return {
    text: best.phrase.entry.text,
    gloss: best.phrase.entry.gloss,
    words: best.used
      .map((l) => ({ line_index: l.line_index, i: l.word.i, text: l.word.text }))
      .sort((a, b) => a.line_index - b.line_index || a.i - b.i),
  };
}
