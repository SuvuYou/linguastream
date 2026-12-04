export interface Sense {
  gloss: string;
  glosses: string[];
  tags: string[];
  example: string | null;
  example_en: string | null;
}

export interface Term {
  word: string;
  tags: string[];
  note: string | null;
}

export interface Relations {
  phrases: Term[];
  related: Term[];
  synonyms: Term[];
  antonyms: Term[];
}

export type PartKind = "prefix" | "suffix" | "interfix" | "word";

export interface ConstructionPart {
  word: string;
  kind: PartKind;
  gloss: string | null;
}

export interface Construction {
  source: "wiktionary" | "split";
  parts: ConstructionPart[];
}

export interface EntryRow {
  word: string;
  pos: string;
  gender: string | null;
  plural: string | null;
  flags: string[];
  senses: Sense[];
  ipa: string[];
  syllables: string[];
  construction: Construction | null;
  relations: Relations;
}

export const RELATIONS_LIMIT = 200;

export interface FormRow {
  form: string;
  lemma: string;
  pos: string;
  tags: string[];
}

export interface ParsedLine {
  entry: EntryRow | null;
  forms: FormRow[];
}

interface RawForm {
  form?: string;
  tags?: string[];
}

interface RawExample {
  text?: string;
  english?: string;
  translation?: string;
}

interface RawTerm {
  word?: string;
  tags?: string[];
  english?: string;
  translation?: string;
}

interface RawSense {
  synonyms?: RawTerm[];
  antonyms?: RawTerm[];
  glosses?: string[];
  raw_glosses?: string[];
  tags?: string[];
  categories?: (string | { name?: string })[];
  examples?: RawExample[];
  form_of?: { word?: string }[];
  alt_of?: { word?: string }[];
}

interface RawEntry {
  lang_code?: string;
  word?: string;
  pos?: string;
  tags?: string[];
  categories?: (string | { name?: string })[];
  head_templates?: { expansion?: string }[];
  forms?: RawForm[];
  senses?: RawSense[];
  sounds?: { ipa?: string }[];
  hyphenations?: { parts?: string[] }[];
  etymology_templates?: { name?: string; args?: Record<string, string> }[];
  derived?: RawTerm[];
  related?: RawTerm[];
  synonyms?: RawTerm[];
  antonyms?: RawTerm[];
}

const SKIP_FORM_TAGS = new Set([
  "table-tags",
  "inflection-template",
  "class",
  "romanization",
  "error-unknown-tag",
  "auxiliary",
]);

function categories(entry: RawEntry): string[] {
  const all = [...(entry.categories ?? []), ...(entry.senses ?? []).flatMap((s) => s.categories ?? [])];
  return all.map((c) => (typeof c === "string" ? c : (c.name ?? "")));
}

export function genderOf(entry: RawEntry): string | null {
  const tags = new Set([...(entry.tags ?? []), ...(entry.senses ?? []).flatMap((s) => s.tags ?? [])]);
  let found = (
    [
      ["m", "masculine"],
      ["f", "feminine"],
      ["n", "neuter"],
    ] as const
  )
    .filter(([, tag]) => tags.has(tag))
    .map(([g]) => g as string);
  if (found.length === 0) {
    for (const head of entry.head_templates ?? []) {
      const match = /^\S+(?:\s\S+)*?\s(m|f|n)(?:\s|,|$|\()/.exec(head.expansion ?? "");
      if (match) {
        found = [match[1]!];
        break;
      }
    }
  }
  return found.length ? [...new Set(found)].sort().join(",") : null;
}

const usableForm = (form: RawForm) =>
  !!form.form && form.form !== "-" && form.form !== "—" && !(form.tags ?? []).some((t) => SKIP_FORM_TAGS.has(t));

export function pluralOf(entry: RawEntry): string | null {
  for (const form of entry.forms ?? []) {
    const tags = new Set(form.tags ?? []);
    if (!usableForm(form) || !tags.has("plural")) continue;
    if (tags.has("nominative") || tags.size === 1) return form.form!;
  }
  return null;
}

export function flagsOf(entry: RawEntry, pos: string): string[] {
  if (pos !== "verb") return [];
  const flags = new Set<string>();
  const cats = categories(entry).join(" | ").toLowerCase();
  const word = entry.word ?? "";
  const split = (entry.forms ?? []).some((form) => {
    if (!usableForm(form)) return false;
    const parts = form.form!.split(" ");
    return parts.length === 2 && parts[1]!.length > 0 && word.startsWith(parts[1]!) && word !== parts[1];
  });
  if (/(?<!in)separable verbs/.test(cats) || split) flags.add("separable");
  if (cats.includes("sein as auxiliary")) flags.add("aux-sein");
  if ((entry.senses ?? []).some((s) => (s.tags ?? []).includes("reflexive"))) flags.add("reflexive");
  return [...flags].sort();
}

export function sensesOf(entry: RawEntry): Sense[] {
  const out: Sense[] = [];
  for (const sense of entry.senses ?? []) {
    if (sense.form_of?.length || sense.alt_of?.length) continue;
    const glosses = sense.glosses?.length ? sense.glosses : sense.raw_glosses;
    if (!glosses?.length) continue;
    const example = (sense.examples ?? []).find((e) => e.text);
    out.push({
      gloss: glosses[glosses.length - 1]!,
      glosses,
      tags: sense.tags ?? [],
      example: example?.text ?? null,
      example_en: example?.english ?? example?.translation ?? null,
    });
  }
  return out;
}

export function ipaOf(entry: RawEntry): string[] {
  const all = (entry.sounds ?? []).map((sound) => sound.ipa?.trim()).filter((ipa): ipa is string => !!ipa);
  return [...new Set(all)];
}

export function syllablesOf(entry: RawEntry): string[] {
  const parts = (entry.hyphenations ?? []).find((h) => h.parts?.length)?.parts ?? [];
  return parts.filter((part) => part.length > 0);
}

const CONSTRUCTION_TEMPLATES = new Set(["compound", "af", "affix", "prefix", "suffix", "surf", "confix"]);
const PLAIN_PART = /^-?[\p{Script=Latin}][\p{Script=Latin}' .]*-?$/u;

function kindOf(word: string): PartKind {
  if (word.startsWith("-") && word.endsWith("-") && word.length > 2) return "interfix";
  if (word.startsWith("-")) return "suffix";
  if (word.endsWith("-")) return "prefix";
  return "word";
}

function templateParts(args: Record<string, string>, name: string): ConstructionPart[] | null {
  const keys = Object.keys(args)
    .filter((key) => /^\d+$/.test(key) && key !== "1")
    .sort((a, b) => Number(a) - Number(b));
  const parts: ConstructionPart[] = [];
  for (const [i, key] of keys.entries()) {
    const raw = args[key]!.trim();
    const inline = /<t:([^>]*)>/.exec(raw)?.[1]?.trim();
    let word = raw.replace(/<[^>]*>/g, "").trim();
    if (!word) continue;
    if (!PLAIN_PART.test(word) || Object.keys(args).some((k) => /^lang\d*$/.test(k))) return null;
    const last = i === keys.length - 1;
    if (name === "prefix" && !last && !word.endsWith("-")) word = `${word}-`;
    if (name === "suffix" && i > 0 && !word.startsWith("-")) word = `-${word}`;
    if (name === "confix" && i === 0 && !word.endsWith("-")) word = `${word}-`;
    if (name === "confix" && last && i > 0 && !word.startsWith("-")) word = `-${word}`;
    const n = i + 1;
    const gloss = inline || args[`t${n}`]?.trim() || args[`gloss${n}`]?.trim() || null;
    parts.push({ word, kind: kindOf(word), gloss });
  }
  return parts.length >= 2 ? parts : null;
}

export function constructionOf(entry: RawEntry, language: string, flags: string[]): Construction | null {
  for (const template of entry.etymology_templates ?? []) {
    if (!CONSTRUCTION_TEMPLATES.has(template.name ?? "") || template.args?.["1"] !== language) continue;
    const parts = templateParts(template.args, template.name!);
    if (parts) return { source: "wiktionary", parts };
  }
  if (!flags.includes("separable")) return null;
  const word = entry.word ?? "";
  for (const form of entry.forms ?? []) {
    if (!usableForm(form)) continue;
    const prefix = form.form!.split(" ")[1];
    if (form.form!.split(" ").length === 2 && prefix && word.startsWith(prefix) && word.length > prefix.length) {
      return {
        source: "split",
        parts: [
          { word: `${prefix}-`, kind: "prefix", gloss: null },
          { word: word.slice(prefix.length), kind: "word", gloss: null },
        ],
      };
    }
  }
  return null;
}

function terms(raw: RawTerm[], headword: string, keep: (word: string) => boolean): Term[] {
  const seen = new Set<string>([headword]);
  const out: Term[] = [];
  for (const term of raw) {
    const word = term.word?.trim();
    if (!word || seen.has(word) || !keep(word)) continue;
    seen.add(word);
    out.push({ word, tags: term.tags ?? [], note: term.english ?? term.translation ?? null });
    if (out.length >= RELATIONS_LIMIT) break;
  }
  return out;
}

export function relationsOf(entry: RawEntry): Relations {
  const word = entry.word ?? "";
  const linked = [...(entry.derived ?? []), ...(entry.related ?? [])];
  const fromSenses = (key: "synonyms" | "antonyms") => (entry.senses ?? []).flatMap((sense) => sense[key] ?? []);
  const phrase = (text: string) => /\s/.test(text);
  return {
    phrases: terms(linked, word, phrase),
    related: terms(linked, word, (text) => !phrase(text)),
    synonyms: terms([...(entry.synonyms ?? []), ...fromSenses("synonyms")], word, () => true),
    antonyms: terms([...(entry.antonyms ?? []), ...fromSenses("antonyms")], word, () => true),
  };
}

export function parseLine(line: string, language = "de"): ParsedLine {
  let entry: RawEntry;
  try {
    entry = JSON.parse(line) as RawEntry;
  } catch {
    return { entry: null, forms: [] };
  }
  const word = entry.word;
  const pos = entry.pos ?? "";
  if (entry.lang_code !== language || !word) return { entry: null, forms: [] };

  const forms = new Map<string, FormRow>();
  const add = (row: FormRow) => forms.set(JSON.stringify([row.form, row.lemma, row.pos, row.tags]), row);
  add({ form: word, lemma: word, pos, tags: [] });
  for (const sense of entry.senses ?? []) {
    for (const base of sense.form_of ?? []) {
      if (base.word) add({ form: word, lemma: base.word, pos, tags: ["form-of"] });
    }
  }

  const senses = sensesOf(entry);
  if (senses.length === 0) return { entry: null, forms: [...forms.values()] };
  const flags = flagsOf(entry, pos);

  for (const form of entry.forms ?? []) {
    if (usableForm(form)) add({ form: form.form!, lemma: word, pos, tags: form.tags ?? [] });
  }
  return {
    entry: {
      word,
      pos,
      gender: pos === "noun" ? genderOf(entry) : null,
      plural: pos === "noun" ? pluralOf(entry) : null,
      flags,
      senses,
      ipa: ipaOf(entry),
      syllables: syllablesOf(entry),
      construction: constructionOf(entry, language, flags),
      relations: relationsOf(entry),
    },
    forms: [...forms.values()],
  };
}

export function parseFrequencyLine(line: string): { word: string; count: number } | null {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 2) return null;
  const count = Number(parts[1]);
  if (!Number.isInteger(count) || count < 0) return null;
  return { word: parts[0]!.toLowerCase(), count };
}
