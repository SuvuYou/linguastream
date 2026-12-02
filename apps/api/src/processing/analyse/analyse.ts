import type { NlpToken } from "./nlp-client";

export interface StoredWord {
  i: number;
  text: string;
  start_ms: number;
  sentence_end?: true;
  lemma?: string;
  pos?: string;
  tag?: string;
  morph?: string;
  dep?: string;
  head?: number;
  particle_of?: number;
}

export interface StoredLine {
  index: number;
  words: StoredWord[];
}

export interface AnalysedLine {
  index: number;
  words: StoredWord[];
  lemmas: string[];
}

interface SentenceWord {
  word: StoredWord;
  offset: number;
}

export interface Sentence {
  text: string;
  words: SentenceWord[];
}

export const NO_LEMMA_POS = new Set(["PUNCT", "SYM", "NUM", "SPACE", "X"]);
export const HAS_LETTER = /\p{L}/u;

export function sentencesOf(lines: StoredLine[]): Sentence[] {
  const sentences: Sentence[] = [];
  let current: SentenceWord[] = [];
  let length = 0;
  const flush = () => {
    if (current.length === 0) return;
    sentences.push({
      text: current.map((w) => w.word.text).join(" "),
      words: current,
    });
    current = [];
    length = 0;
  };
  for (const line of lines) {
    for (const word of line.words) {
      current.push({ word, offset: length });
      length += word.text.length + 1;
      if (word.sentence_end) flush();
    }
  }
  flush();
  return sentences;
}

function mainToken(tokens: NlpToken[]): NlpToken | undefined {
  return (
    tokens.find((t) => t.pos !== "PUNCT" && HAS_LETTER.test(t.text)) ??
    tokens.find((t) => t.pos !== "PUNCT")
  );
}

export interface ParticleLink {
  particle: StoredWord;
  verb: StoredWord;
  particleLemma: string;
}

export function applyTokens(sentence: Sentence, tokens: NlpToken[]): ParticleLink[] {
  const wordOfToken = tokens.map((token) => {
    let k = sentence.words.length - 1;
    while (k > 0 && sentence.words[k]!.offset > token.start) k--;
    return k;
  });
  const tokensOfWord = sentence.words.map(() => [] as number[]);
  wordOfToken.forEach((k, t) => tokensOfWord[k]!.push(t));

  const main = tokensOfWord.map((list) => {
    const token = mainToken(list.map((t) => tokens[t]!));
    return token ? tokens.indexOf(token) : -1;
  });

  sentence.words.forEach(({ word }, k) => {
    const t = main[k]!;
    if (t < 0) return;
    const token = tokens[t]!;
    word.lemma = token.lemma;
    word.pos = token.pos;
    word.tag = token.tag;
    word.morph = token.morph;
    word.dep = token.dep;
    word.head = sentence.words[wordOfToken[token.head] ?? k]!.word.i;
  });

  const links: ParticleLink[] = [];
  sentence.words.forEach(({ word }, k) => {
    const t = main[k]!;
    if (t < 0 || tokens[t]!.dep !== "svp") return;
    const verbWord = sentence.words[wordOfToken[tokens[t]!.head]!];
    if (!verbWord || verbWord.word === word || !verbWord.word.lemma) return;
    links.push({ particle: word, verb: verbWord.word, particleLemma: tokens[t]!.lemma.toLowerCase() });
  });
  return links;
}

export function lemmasOf(words: StoredWord[]): string[] {
  const lemmas = new Set<string>();
  for (const word of words) {
    if (
      !word.lemma ||
      !word.pos ||
      NO_LEMMA_POS.has(word.pos) ||
      !HAS_LETTER.test(word.lemma)
    )
      continue;
    lemmas.add(word.lemma);
  }
  return [...lemmas];
}

export type DictionaryPos = "verb" | "adj" | "adv";

export interface NounForm {
  entry: boolean;
  lemmas: string[];
}

export interface LemmaLexicon {
  nounForms(forms: string[]): Promise<Map<string, NounForm>>;
  entryWords(words: string[]): Promise<Set<string>>;
  headwords(pos: DictionaryPos[], words: string[]): Promise<Set<string> | null>;
  formLemmas(pos: DictionaryPos[], forms: string[]): Promise<Map<string, string>>;
}

const LEMMA_GROUPS: { spacy: string[]; dictionary: DictionaryPos[] }[] = [
  { spacy: ["VERB", "AUX"], dictionary: ["verb"] },
  { spacy: ["ADJ", "ADV"], dictionary: ["adj", "adv"] },
];

const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

export async function preferWrittenNouns(
  words: StoredWord[],
  nouns: Pick<LemmaLexicon, "nounForms" | "entryWords">,
): Promise<void> {
  const nounWords = words.filter((w) => w.pos === "NOUN" && w.lemma && w.particle_of === undefined);
  const forms = [...new Set(nounWords.map((w) => w.text.replace(EDGE_PUNCTUATION, "")).filter(Boolean))];
  if (forms.length === 0) return;
  const found = await nouns.nounForms(forms);
  const fallback = nounWords.filter((w) => {
    const known = found.get(w.text.replace(EDGE_PUNCTUATION, ""));
    return known && !known.entry && known.lemmas.length === 1 && !known.lemmas.includes(w.lemma!);
  });
  const entries = fallback.length > 0 ? await nouns.entryWords([...new Set(fallback.map((w) => w.lemma!))]) : new Set<string>();
  for (const word of nounWords) {
    const form = word.text.replace(EDGE_PUNCTUATION, "");
    const known = found.get(form);
    if (!known || known.lemmas.includes(word.lemma!)) continue;
    if (known.entry) word.lemma = form;
    else if (known.lemmas.length === 1 && !entries.has(word.lemma!)) word.lemma = known.lemmas[0]!;
  }
}

const bareForm = (text: string) => text.replace(EDGE_PUNCTUATION, "").toLowerCase();

export async function correctLemmas(words: StoredWord[], lexicon: LemmaLexicon): Promise<void> {
  for (const { spacy, dictionary } of LEMMA_GROUPS) {
    const group = words.filter((w) => w.lemma && w.pos && spacy.includes(w.pos));
    if (group.length === 0) continue;
    const lemmas = [...new Set(group.map((w) => w.lemma!))];
    const known = await lexicon.headwords(dictionary, lemmas);
    if (!known) return;
    const candidates = group.filter((w) => !known.has(w.lemma!.toLowerCase()));
    const elsewhere = await lexicon.entryWords([...new Set(candidates.map((w) => w.lemma!))]);
    const unknown = candidates.filter((w) => !elsewhere.has(w.lemma!));
    const forms = [...new Set(unknown.map((w) => bareForm(w.text)).filter(Boolean))];
    if (forms.length === 0) continue;
    const byForm = await lexicon.formLemmas(dictionary, forms);
    for (const word of unknown) {
      const lemma = byForm.get(bareForm(word.text));
      if (lemma) word.lemma = lemma;
    }
  }
}

export async function joinParticles(links: ParticleLink[], lexicon: LemmaLexicon | null): Promise<void> {
  const joined = links.map(({ verb, particleLemma }) =>
    verb.lemma!.startsWith(particleLemma) ? verb.lemma! : particleLemma + verb.lemma!,
  );
  const verbs = lexicon && links.length > 0 ? await lexicon.headwords(["verb"], [...new Set(joined)]) : null;
  links.forEach(({ particle, verb }, k) => {
    const lemma = joined[k]!;
    if (verbs && !verbs.has(lemma.toLowerCase())) return;
    verb.lemma = lemma;
    particle.lemma = lemma;
    particle.particle_of = verb.i;
  });
}

export async function analyseLines(
  lines: StoredLine[],
  analyse: (sentences: string[]) => Promise<NlpToken[][]>,
  lexicon: LemmaLexicon | null = null,
): Promise<AnalysedLine[]> {
  const sentences = sentencesOf(lines);
  const tokens =
    sentences.length > 0 ? await analyse(sentences.map((s) => s.text)) : [];
  const links = sentences.flatMap((sentence, k) => applyTokens(sentence, tokens[k] ?? []));
  const words = lines.flatMap((line) => line.words);
  if (lexicon) await correctLemmas(words, lexicon);
  await joinParticles(links, lexicon);
  if (lexicon) await preferWrittenNouns(words, lexicon);
  return lines.map((line) => ({
    index: line.index,
    words: line.words,
    lemmas: lemmasOf(line.words),
  }));
}
