import { casePhrases } from "@linguastream/db";
import type { CasePhrase, FiniteVerb, GrammarGender, LineGrammar } from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";

export interface NounInfo {
  gender: GrammarGender | null;
}

const ENDINGS = new Set(["e", "st", "t", "en", "et", "est", "n"]);

const feature = (morph: string | undefined, name: string) => new RegExp(`(?:^|\\|)${name}=(\\w+)`).exec(morph ?? "")?.[1];

export function splitEnding(form: string, lemma: string | undefined, particle?: string): Pick<FiniteVerb, "stem" | "ending"> {
  if (!lemma) return { stem: null, ending: null };
  const lower = lemma.toLowerCase();
  const base = particle && lower.startsWith(particle.toLowerCase()) ? lower.slice(particle.length) : lower;
  const stem = base.endsWith("en") ? base.slice(0, -2) : base.endsWith("n") ? base.slice(0, -1) : null;
  if (!stem || !form.toLowerCase().startsWith(stem)) return { stem: null, ending: null };
  const ending = form.slice(stem.length);
  return ENDINGS.has(ending.toLowerCase()) ? { stem: form.slice(0, stem.length), ending } : { stem: null, ending: null };
}

function subtree(words: readonly StoredWord[], root: number): StoredWord[] {
  const out: StoredWord[] = [];
  const stack = [root];
  const seen = new Set<number>();
  while (stack.length) {
    const i = stack.pop()!;
    if (seen.has(i)) continue;
    seen.add(i);
    const word = words.find((w) => w.i === i);
    if (word) out.push(word);
    for (const child of words) if (child.head === i && child.i !== i && !CLAUSES.has(child.dep ?? "")) stack.push(child.i);
  }
  return out;
}

const CLAUSES = new Set(["rc", "oc", "re", "cj", "par"]);

export function verbPosition(words: readonly StoredWord[], verb: StoredWord): FiniteVerb["position"] {
  const children = words.filter((w) => w.head === verb.i && w.i !== verb.i);
  if (children.some((w) => w.dep === "cp") || verb.dep === "rc") return "end";
  const before = subtree(words, verb.i).filter((w) => w.i < verb.i && w.pos !== "PUNCT");
  return before.length === 0 ? "first" : "second";
}

export function finiteVerbs(words: readonly StoredWord[]): FiniteVerb[] {
  return words
    .filter((w) => feature(w.morph, "VerbForm") === "Fin" && w.particle_of === undefined)
    .map((verb) => {
      const particle = words.find((w) => w.particle_of === verb.i);
      const person = Number(feature(verb.morph, "Person"));
      const number = feature(verb.morph, "Number");
      return {
        i: verb.i,
        person: person === 1 || person === 2 || person === 3 ? person : null,
        number: number === "Sing" ? "sing" : number === "Plur" ? "plur" : null,
        ...splitEnding(verb.text, verb.lemma, particle?.text),
        position: verbPosition(words, verb),
        particle: particle?.i ?? null,
      };
    });
}

const GENDER_OF: Record<string, GrammarGender> = { Masc: "m", Fem: "f", Neut: "n" };

function agreement(members: readonly StoredWord[], nouns: ReadonlyMap<string, NounInfo>): Pick<CasePhrase, "gender" | "plural"> {
  const nominal = members.filter((w) => w.pos !== "ADP");
  const plural = nominal.some((w) => feature(w.morph, "Number") === "Plur");
  const marked = nominal.map((w) => GENDER_OF[feature(w.morph, "Gender") ?? ""]).find(Boolean);
  const noun = nominal.find((w) => w.pos === "NOUN" && w.lemma);
  return { gender: plural ? null : (marked ?? (noun ? (nouns.get(noun.lemma!)?.gender ?? null) : null)), plural };
}

const PRONOUNS = new Set([
  "ich", "du", "er", "sie", "es", "wir", "ihr", "mich", "dich", "ihn", "uns", "euch", "mir", "dir", "ihm", "ihnen", "sich",
  "man", "wer", "wen", "wem", "was", "jemand", "jemanden", "jemandem", "niemand", "niemanden", "niemandem", "etwas", "nichts", "beide", "beides",
]);
const PRONOUN_STEMS = /^(d(er|ie|as|en|em|es|enen|eren|essen)|dies\w*|jed\w*|kein\w*|welch\w*|all\w*|viel\w*|ein\w*|manch\w*|einig\w*|mein\w*|dein\w*|sein\w*|ihr\w*|unser\w*|euer\w*|eur\w*)$/;

export const isPronoun = (text: string) => {
  const word = text.toLowerCase().replace(/[^\p{L}]/gu, "");
  return PRONOUNS.has(word) || PRONOUN_STEMS.test(word);
};

const NOT_NOUNS = new Set([
  "ah", "äh", "ähm", "oh", "uh", "hm", "hmm", "ja", "jo", "nee", "nein", "na", "naja", "tja", "okay", "ok", "genau", "also",
  "wieso", "warum", "weshalb", "wie", "wo", "wann", "bitte", "danke", "hallo", "hey", "tschüss", "krass", "safe", "legit",
]);

export function looksLikeNoun(text: string): boolean {
  const word = text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  return /^\p{Lu}[\p{L}-]*$/u.test(word) && !NOT_NOUNS.has(word.toLowerCase());
}

function keep(phrase: CasePhrase, words: readonly StoredWord[], nouns: ReadonlyMap<string, NounInfo>): boolean {
  if (phrase.solid || phrase.words.length > 1) return true;
  const word = words.find((w) => w.i === phrase.words[0]);
  if (!word) return false;
  if (word.pos === "PRON") return isPronoun(word.text);
  return nouns.has(word.lemma ?? word.text) || looksLikeNoun(word.text);
}

export function lineGrammar(index: number, words: readonly StoredWord[], nouns: ReadonlyMap<string, NounInfo>): LineGrammar {
  const phrases = casePhrases(words)
    .map(({ words: members, case: grammarCase, solid, reason, cue }) => ({
      words: members,
      case: grammarCase,
      solid,
      reason,
      cue,
      ...agreement(words.filter((w) => members.includes(w.i)), nouns),
    }))
    .filter((phrase) => keep(phrase, words, nouns));
  return {
    line_index: index,
    words: words.map((w) => ({
      i: w.i,
      text: w.text,
      gender: w.pos === "NOUN" && w.lemma ? (nouns.get(w.lemma)?.gender ?? null) : null,
    })),
    phrases,
    verbs: finiteVerbs(words),
  };
}
