import type { CasePhrase, FiniteVerb, GrammarCase, GrammarGender, LineGrammar } from "@linguastream/contracts";

export const CASES: Record<GrammarCase, { short: string; name: string; colour: string }> = {
  Nom: { short: "NOM", name: "Nominative", colour: "#2F8FEA" },
  Acc: { short: "AKK", name: "Accusative", colour: "#E0393E" },
  Dat: { short: "DAT", name: "Dative", colour: "#EE7A26" },
  Gen: { short: "GEN", name: "Genitive", colour: "#2DA44E" },
};

export const GENDERS: Record<GrammarGender, { article: string; name: string; colour: string }> = {
  m: { article: "der", name: "masculine", colour: "#8EC5FF" },
  f: { article: "die", name: "feminine", colour: "#FFB3BF" },
  n: { article: "das", name: "neuter", colour: "#B9F3C6" },
};

export const CASE_ORDER: readonly GrammarCase[] = ["Nom", "Acc", "Dat", "Gen"];

export const ARTICLE_COLUMNS = ["masculine", "feminine", "neuter", "plural"] as const;

export const DEFINITE: Record<GrammarCase, readonly string[]> = {
  Nom: ["der", "die", "das", "die"],
  Acc: ["den", "die", "das", "die"],
  Dat: ["dem", "der", "dem", "den"],
  Gen: ["des", "der", "des", "der"],
};

export const INDEFINITE: Record<GrammarCase, readonly string[]> = {
  Nom: ["ein", "eine", "ein", "–"],
  Acc: ["einen", "eine", "ein", "–"],
  Dat: ["einem", "einer", "einem", "–"],
  Gen: ["eines", "einer", "eines", "–"],
};

export function articleColumn(phrase: Pick<CasePhrase, "gender" | "plural">): number | null {
  if (phrase.plural) return 3;
  return phrase.gender === "m" ? 0 : phrase.gender === "f" ? 1 : phrase.gender === "n" ? 2 : null;
}

export function caseExplanation(phrase: CasePhrase): string {
  const name = CASES[phrase.case].name;
  if (phrase.reason === "preposition") return `${name}: fixed by “${phrase.cue}”`;
  if (phrase.reason === "form") return `${name}: “${phrase.cue}” only fits the ${name.toLowerCase()}`;
  return `${name} (probably): the parser's reading, which can be wrong`;
}

const PERSON = { 1: "1st", 2: "2nd", 3: "3rd" } as const;
const POSITION = { first: "1st place", second: "2nd place", end: "end of clause" } as const;

export function verbLabel(verb: FiniteVerb): string {
  const parts = [
    verb.person && verb.number ? `${PERSON[verb.person]} ps. ${verb.number === "sing" ? "sg." : "pl."}` : null,
    verb.position ? POSITION[verb.position] : null,
  ];
  return parts.filter(Boolean).join(" · ") || "verb";
}

export function verbShortLabel(verb: FiniteVerb): string {
  if (!verb.person || !verb.number) return "verb";
  return `${PERSON[verb.person]} ${verb.number === "sing" ? "sg." : "pl."}`;
}

export type GrammarSegment =
  | { kind: "phrase"; phrase: CasePhrase; words: LineGrammar["words"] }
  | { kind: "word"; word: LineGrammar["words"][number]; verb: FiniteVerb | null; particleOf: FiniteVerb | null };

export function grammarSegments(grammar: LineGrammar): GrammarSegment[] {
  const phraseOf = new Map<number, CasePhrase>();
  for (const phrase of grammar.phrases) for (const i of phrase.words) if (!phraseOf.has(i)) phraseOf.set(i, phrase);
  const segments: GrammarSegment[] = [];
  for (const word of grammar.words) {
    const phrase = phraseOf.get(word.i);
    const last = segments.at(-1);
    if (phrase) {
      if (last?.kind === "phrase" && last.phrase === phrase) last.words.push(word);
      else segments.push({ kind: "phrase", phrase, words: [word] });
      continue;
    }
    segments.push({
      kind: "word",
      word,
      verb: grammar.verbs.find((v) => v.i === word.i) ?? null,
      particleOf: grammar.verbs.find((v) => v.particle === word.i) ?? null,
    });
  }
  return segments;
}

export function grammarSummary(grammar: LineGrammar): string {
  const verb = grammar.verbs[0];
  const word = verb ? grammar.words.find((w) => w.i === verb.i)?.text : undefined;
  const phrases = grammar.phrases.length;
  return [
    verb && word ? `${word} · ${verbLabel(verb)}` : null,
    phrases ? `${phrases} ${phrases === 1 ? "phrase" : "phrases"}` : "no case phrases",
  ]
    .filter(Boolean)
    .join(" · ");
}
