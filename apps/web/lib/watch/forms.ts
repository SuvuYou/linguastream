import type { DictionaryEntry, WordForm } from "@linguastream/contracts";
import { groupForms } from "./grammar";

export interface FormCell {
  label: string;
  forms: string[];
  here: boolean;
}

export interface FormSection {
  title: string;
  rows: FormCell[];
}

export interface NounCell {
  article: string | null;
  forms: string[];
  here: boolean;
}

export interface NounRow {
  label: string;
  singular: NounCell;
  plural: NounCell;
}

export interface DeclensionRow {
  label: string;
  cells: FormCell[];
}

export type Declension = "strong" | "weak" | "mixed";

export type FormsView =
  | { kind: "verb"; key: FormCell[]; sections: FormSection[]; more: FormSection[] }
  | { kind: "noun"; rows: NounRow[]; diminutives: string[] }
  | {
      kind: "adjective";
      key: FormCell[];
      beforeNoun: FormCell[];
      declension: Record<Declension, DeclensionRow[]>;
    }
  | { kind: "list"; rows: FormCell[] };

export interface FormsInput {
  forms: readonly WordForm[];
  entries: readonly DictionaryEntry[];
  lemma: string | null;
  word: { text: string; morph: string | null };
}

interface Form {
  form: string;
  tags: Set<string>;
}

const HIDDEN = new Set([
  "table-tags",
  "inflection-template",
  "class",
  "canonical",
  "form-of",
  "auxiliary",
  "romanization",
  "error-unknown-tag",
]);
const VARIANTS = new Set(["colloquial", "nonstandard", "dialectal", "archaic", "obsolete", "uncommon", "alternative"]);

const isVariant = (tags: readonly string[]) => tags.some((tag) => VARIANTS.has(tag) || /^\p{Lu}/u.test(tag));

const has = (form: Form, ...tags: string[]) => tags.every((tag) => form.tags.has(tag));
const lacks = (form: Form, ...tags: string[]) => tags.every((tag) => !form.tags.has(tag));

function pick(forms: readonly Form[], test: (form: Form) => boolean): string[] {
  const out: string[] = [];
  for (const form of forms) if (test(form) && !out.includes(form.form)) out.push(form.form);
  return out;
}

const cell = (label: string, forms: string[]): FormCell => ({ label, forms, here: false });

function morphOf(morph: string | null): Map<string, string> {
  if (!morph) return new Map();
  return new Map(morph.split("|").map((pair) => pair.split("=") as [string, string]));
}

const sameWord = (a: string, b: string) => a.toLocaleLowerCase("de") === b.toLocaleLowerCase("de");
const matchesText = (forms: readonly string[], text: string) =>
  forms.some((form) => sameWord(form, text) || sameWord(form.split(" ")[0]!, text));

function markFirst(cells: FormCell[], text: string): boolean {
  const target = cells.find((c) => matchesText(c.forms, text));
  if (target) target.here = true;
  return !!target;
}

const PERSONS = [
  ["ich", "first-person", "singular"],
  ["du", "second-person", "singular"],
  ["er / sie / es", "third-person", "singular"],
  ["wir", "first-person", "plural"],
  ["ihr", "second-person", "plural"],
  ["sie / Sie", "third-person", "plural"],
] as const;

const PERSON_TAGS: Record<string, string> = { "1": "first-person", "2": "second-person", "3": "third-person" };

function personRows(forms: readonly Form[], test: (form: Form) => boolean): FormCell[] {
  return PERSONS.map(([label, person, number]) => cell(label, pick(forms, (f) => has(f, person, number) && test(f))));
}

const politeImperative = (form: string) => {
  const [verb, ...rest] = form.split(" ");
  return [verb, "Sie", ...rest].join(" ") + "!";
};

function section(title: string, rows: FormCell[]): FormSection | null {
  const shown = rows.filter((row) => row.forms.length > 0);
  return shown.length ? { title, rows: shown } : null;
}

function verbTarget(morph: Map<string, string>): [string, string] | null {
  const number = morph.get("Number") === "Plur" ? "plural" : "singular";
  const person = PERSONS.find(([, p, n]) => p === PERSON_TAGS[morph.get("Person") ?? ""] && n === number)?.[0];
  const verbForm = morph.get("VerbForm");
  const mood = morph.get("Mood");
  const tense = morph.get("Tense");
  if (verbForm === "Part") return ["Infinitive and participles", tense === "Pres" ? "present participle" : "past participle"];
  if (verbForm === "Inf") return ["Infinitive and participles", "infinitive"];
  if (mood === "Imp") return ["Imperative", morph.get("Number") === "Plur" ? "ihr" : "du"];
  if (!person) return null;
  if (mood === "Sub") return [tense === "Past" ? "Subjunctive II" : "Subjunctive I", person];
  if (tense === "Pres") return ["Present", person];
  if (tense === "Past") return ["Past", person];
  return null;
}

function verbView(all: readonly Form[], entry: DictionaryEntry | undefined, input: FormsInput): FormsView | null {
  const simple = all.filter((f) => lacks(f, "multiword-construction", "subordinate-clause"));
  const notOther = (f: Form) => lacks(f, "subjunctive", "imperative", "participle", "infinitive");
  const present = personRows(simple, (f) => has(f, "present") && notOther(f));
  const past = personRows(simple, (f) => (has(f, "preterite") || has(f, "past")) && notOther(f));
  if (![...present, ...past].some((row) => row.forms.length)) return null;

  const du = pick(simple, (f) => has(f, "imperative", "second-person", "singular"));
  const ihr = pick(simple, (f) => has(f, "imperative", "plural") && lacks(f, "first-person", "third-person"));
  const imperative =
    du.length || ihr.length
      ? [
          cell("du", du.map((f) => `${f}!`)),
          cell("ihr", ihr.map((f) => `${f}!`)),
          cell("Sie", present[5]!.forms.slice(0, 1).map(politeImperative)),
        ]
      : [];

  const pastParticiple = pick(simple, (f) => has(f, "participle", "past"));
  const perfect = pick(all, (f) =>
    has(f, "multiword-construction", "perfect", "indicative", "third-person", "singular"),
  );
  const auxiliary = entry?.flags.includes("aux-sein") ? "ist" : "hat";
  const key = [
    cell("3rd person present", present[2]!.forms),
    cell("Past", past[2]!.forms),
    cell("Perfect", perfect.length ? perfect : pastParticiple.slice(0, 1).map((p) => `${auxiliary} ${p}`)),
  ].filter((c) => c.forms.length > 0);

  const sections = [section("Present", present), section("Past", past), section("Imperative", imperative)].flatMap(
    (s) => (s ? [s] : []),
  );
  const more = [
    section("Subjunctive I", personRows(simple, (f) => has(f, "subjunctive-i"))),
    section("Subjunctive II", personRows(simple, (f) => has(f, "subjunctive-ii"))),
    section("Infinitive and participles", [
      cell("infinitive", pick(simple, (f) => has(f, "infinitive") && lacks(f, "infinitive-zu"))),
      cell("zu-infinitive", pick(simple, (f) => has(f, "infinitive-zu"))),
      cell("present participle", pick(simple, (f) => has(f, "participle", "present"))),
      cell("past participle", pastParticiple),
    ]),
  ].flatMap((s) => (s ? [s] : []));

  const target = verbTarget(morphOf(input.word.morph));
  const found = target && [...sections, ...more].find((s) => s.title === target[0])?.rows.find((r) => r.label === target[1]);
  if (found) found.here = true;
  else markFirst([...sections, ...more].flatMap((s) => s.rows), input.word.text);
  return { kind: "verb", key, sections, more };
}

const CASES = [
  ["Nominative", "nominative", "Nom"],
  ["Genitive", "genitive", "Gen"],
  ["Dative", "dative", "Dat"],
  ["Accusative", "accusative", "Acc"],
] as const;

const ARTICLES: Record<string, readonly string[]> = {
  m: ["der", "des", "dem", "den"],
  f: ["die", "der", "der", "die"],
  n: ["das", "des", "dem", "das"],
  pl: ["die", "der", "den", "die"],
};

function nounView(all: readonly Form[], entry: DictionaryEntry | undefined, input: FormsInput): FormsView | null {
  const gender = entry?.gender && ARTICLES[entry.gender] ? entry.gender : null;
  const rows: NounRow[] = CASES.map(([label, name], i) => ({
    label,
    singular: {
      article: gender ? ARTICLES[gender]![i]! : null,
      forms: pick(all, (f) => has(f, name, "singular") && lacks(f, "diminutive")),
      here: false,
    },
    plural: {
      article: gender ? ARTICLES.pl![i]! : null,
      forms: pick(all, (f) => has(f, name, "plural") && lacks(f, "diminutive")),
      here: false,
    },
  }));
  if (!rows.some((row) => row.singular.forms.length || row.plural.forms.length)) return null;

  const morph = morphOf(input.word.morph);
  const row = rows[CASES.findIndex(([, , code]) => code === morph.get("Case"))];
  const number = morph.get("Number");
  const target = row && (number === "Plur" ? row.plural : number === "Sing" ? row.singular : null);
  if (target && target.forms.length) target.here = true;
  else {
    const cells = rows.flatMap((r) => [r.singular, r.plural]);
    const match = cells.find((c) => matchesText(c.forms, input.word.text));
    if (match) match.here = true;
  }
  return { kind: "noun", rows, diminutives: pick(all, (f) => has(f, "diminutive")) };
}

const COLUMNS = [
  ["masculine", ["masculine", "singular"]],
  ["feminine", ["feminine", "singular"]],
  ["neuter", ["neuter", "singular"]],
  ["plural", ["plural"]],
] as const;

function adjectiveView(all: readonly Form[], input: FormsInput): FormsView | null {
  const positive = (f: Form) => lacks(f, "comparative", "superlative");
  const degree = (name: string) => {
    const bare = pick(all, (f) => f.tags.size === 1 && has(f, name));
    return bare.length ? bare : pick(all, (f) => has(f, name, "predicative")).slice(0, 1);
  };
  const key = [
    cell("Positive", [input.lemma ?? input.word.text]),
    cell("Comparative", degree("comparative")),
    cell("Superlative", degree("superlative")),
  ];
  const masculine = (f: Form) => has(f, "masculine", "nominative", "singular") && positive(f);
  const beforeNoun = [
    cell("definite", pick(all, (f) => masculine(f) && has(f, "weak", "definite"))),
    cell("indefinite", pick(all, (f) => masculine(f) && has(f, "mixed", "indefinite") && lacks(f, "negative"))),
    cell("no article", pick(all, (f) => masculine(f) && has(f, "strong"))),
  ].filter((c) => c.forms.length > 0);
  const table = (type: Declension): DeclensionRow[] =>
    CASES.map(([label, name]) => ({
      label,
      cells: COLUMNS.map(([column, tags]) =>
        cell(
          column,
          pick(all, (f) => has(f, type, name, ...tags) && positive(f) && lacks(f, "negative")),
        ),
      ),
    }));
  const declension = { strong: table("strong"), weak: table("weak"), mixed: table("mixed") };
  const hasDeclension = Object.values(declension).some((rows) => rows.some((r) => r.cells.some((c) => c.forms.length)));
  if (key[1]!.forms.length === 0 && !hasDeclension) return null;

  const shownKey = key.filter((c) => c.forms.length > 0);
  const byDegree: Record<string, string> = { Pos: "Positive", Cmp: "Comparative", Sup: "Superlative" };
  const wanted = byDegree[morphOf(input.word.morph).get("Degree") ?? ""];
  const target = shownKey.find((c) => c.label === wanted);
  if (target) target.here = true;
  else markFirst(shownKey, input.word.text);
  return { kind: "adjective", key: shownKey, beforeNoun, declension };
}

function listView(forms: readonly WordForm[], input: FormsInput): FormsView | null {
  const rows = groupForms(forms).map((group) => cell(group.label, group.forms));
  if (rows.length === 0) return null;
  markFirst(rows, input.word.text);
  return { kind: "list", rows };
}

export function formsView(input: FormsInput): FormsView | null {
  const first = input.entries[0]?.pos;
  const pos = first && input.forms.some((f) => f.pos === first) ? first : input.forms[0]?.pos;
  if (!pos) return null;
  const usable = input.forms.filter(
    (f) => f.pos === pos && f.tags.length > 0 && !f.tags.some((tag) => HIDDEN.has(tag)) && !isVariant(f.tags),
  );
  const all: Form[] = usable.map((f) => ({ form: f.form, tags: new Set(f.tags) }));
  const entry = input.entries.find((e) => e.pos === pos);
  const view =
    pos === "verb"
      ? verbView(all, entry, input)
      : pos === "noun"
        ? nounView(all, entry, input)
        : pos === "adj"
          ? adjectiveView(all, input)
          : null;
  return view ?? listView(usable, input);
}
