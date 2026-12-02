import { analyseLines, lemmasOf, preferWrittenNouns, sentencesOf, type LemmaLexicon, type NounForm, type StoredLine } from "./analyse";
import type { NlpToken } from "./nlp-client";

const word = (i: number, text: string, end = false) => ({
  i,
  text,
  start_ms: i * 300,
  ...(end && { sentence_end: true as const }),
});

const token = (start: number, text: string, lemma: string, pos: string, dep: string, head: number, morph = ""): NlpToken => ({
  start,
  text,
  lemma,
  pos,
  tag: pos === "PUNCT" ? "$." : "X",
  morph,
  dep,
  head,
});

const lines = (): StoredLine[] => [
  { index: 0, words: [word(0, "Ich"), word(1, "fange"), word(2, "morgen")] },
  { index: 1, words: [word(3, "an.", true)] },
  { index: 2, words: [word(4, "Gibt's"), word(5, "Kaffee?", true)] },
];

interface FakeDictionary {
  nouns?: Record<string, NounForm>;
  entries?: string[];
  headwords?: Partial<Record<"verb" | "adj" | "adv", string[]>>;
  forms?: Partial<Record<"verb" | "adj" | "adv", Record<string, string>>>;
}

const lexicon = (dictionary: FakeDictionary | null = {}): LemmaLexicon => ({
  nounForms: async (forms) =>
    new Map(forms.flatMap((f) => (dictionary?.nouns?.[f] ? [[f, dictionary.nouns[f]] as [string, NounForm]] : []))),
  entryWords: async (words) => new Set(words.filter((w) => dictionary?.entries?.includes(w))),
  headwords: async (pos, words) =>
    dictionary
      ? new Set(words.map((w) => w.toLowerCase()).filter((w) => pos.some((p) => dictionary.headwords?.[p]?.includes(w))))
      : null,
  formLemmas: async (pos, forms) =>
    new Map(
      forms.flatMap((f) => {
        const lemmas = new Set(pos.flatMap((p) => dictionary?.forms?.[p]?.[f] ?? []));
        return lemmas.size === 1 ? [[f, [...lemmas][0]!] as [string, string]] : [];
      }),
    ),
});

const oneSentence = (entries: [string, string, string, string, number][]) => {
  const words = entries.map(([text], i) => word(i, text, i === entries.length - 1));
  let offset = 0;
  const tokens = entries.map(([text, lemma, pos, dep, head]) => {
    const t = token(offset, text, lemma, pos, dep, head);
    offset += text.length + 1;
    return t;
  });
  return {
    lines: [{ index: 0, words }] as StoredLine[],
    spacy: async () => [tokens],
  };
};

const lemmasAfter = async (entries: [string, string, string, string, number][], dictionary: FakeDictionary | null) => {
  const sentence = oneSentence(entries);
  const [line] = await analyseLines(sentence.lines, sentence.spacy, lexicon(dictionary));
  return line!.words.map((w) => w.lemma);
};

const spacy = async (sentences: string[]): Promise<NlpToken[][]> => {
  expect(sentences).toEqual(["Ich fange morgen an.", "Gibt's Kaffee?"]);
  return [
    [
      token(0, "Ich", "ich", "PRON", "sb", 1, "Case=Nom|Person=1"),
      token(4, "fange", "fangen", "VERB", "ROOT", 1, "Person=1|Tense=Pres"),
      token(10, "morgen", "morgen", "ADV", "mo", 1),
      token(17, "an", "an", "ADP", "svp", 1),
      token(19, ".", "--", "PUNCT", "punct", 1),
    ],
    [
      token(0, "Gibt", "geben", "VERB", "ROOT", 0),
      token(4, "'s", "es", "PRON", "ep", 0),
      token(7, "Kaffee", "Kaffee", "NOUN", "oa", 0, "Case=Acc"),
      token(13, "?", "--", "PUNCT", "punct", 0),
    ],
  ];
};

describe("sentencesOf", () => {
  it("rebuilds sentences across lines from the sentence ends, with each word's offset", () => {
    const sentences = sentencesOf(lines());
    expect(sentences.map((s) => s.text)).toEqual(["Ich fange morgen an.", "Gibt's Kaffee?"]);
    expect(sentences[0]!.words.map((w) => w.offset)).toEqual([0, 4, 10, 17]);
  });

  it("keeps a trailing run without a sentence end as a sentence", () => {
    expect(sentencesOf([{ index: 0, words: [word(0, "noch"), word(1, "offen")] }]).map((s) => s.text)).toEqual([
      "noch offen",
    ]);
  });
});

describe("analyseLines", () => {
  it("gives each word the data of its main token and points heads at words", async () => {
    const [first, second, third] = await analyseLines(lines(), spacy);
    expect(first!.words[0]).toMatchObject({ lemma: "ich", pos: "PRON", morph: "Case=Nom|Person=1", dep: "sb", head: 1 });
    expect(third!.words[0]).toMatchObject({ text: "Gibt's", lemma: "geben", pos: "VERB", head: 4 });
    expect(third!.words[1]).toMatchObject({ lemma: "Kaffee", pos: "NOUN", head: 4 });
    expect(second!.words[0]).toMatchObject({ i: 3, text: "an.", start_ms: 900, sentence_end: true });
  });

  it("joins a separable verb's particle to the verb in both words", async () => {
    const [first, second] = await analyseLines(lines(), spacy);
    expect(first!.words[1]!.lemma).toBe("anfangen");
    expect(second!.words[0]).toMatchObject({ lemma: "anfangen", particle_of: 1 });
  });

  it("lists each line's distinct lemmas without punctuation or numbers", async () => {
    const analysed = await analyseLines(lines(), spacy);
    expect(analysed.map((l) => l.lemmas)).toEqual([["ich", "anfangen", "morgen"], ["anfangen"], ["geben", "Kaffee"]]);
    expect(
      lemmasOf([
        { i: 0, text: "17", start_ms: 0, lemma: "17", pos: "NUM" },
        { i: 1, text: "-", start_ms: 0, lemma: "--", pos: "PUNCT" },
        { i: 2, text: "Haus", start_ms: 0, lemma: "Haus", pos: "NOUN" },
        { i: 3, text: "Haus.", start_ms: 0, lemma: "Haus", pos: "NOUN" },
      ]),
    ).toEqual(["Haus"]);
  });

  it("doesn't call spaCy for a track without words", async () => {
    const analyse = vi.fn();
    expect(await analyseLines([{ index: 0, words: [] }], analyse)).toEqual([{ index: 0, words: [], lemmas: [] }]);
    expect(analyse).not.toHaveBeenCalled();
  });
});

describe("preferWrittenNouns", () => {
  const noun = (text: string, lemma: string) => [
    { i: 0, text: "Die", start_ms: 0, lemma: "der", pos: "DET" },
    { i: 1, text, start_ms: 300, lemma, pos: "NOUN" },
  ];
  const none = async () => new Set<string>();
  const nounForms = (found: Record<string, NounForm>) =>
    vi.fn(async (forms: string[]) => new Map(forms.filter((f) => found[f]).map((f) => [f, found[f]!] as [string, NounForm])));

  it("uses the written form when the dictionary has it as a noun", async () => {
    const words = noun("Beste!", "Gute");
    const lookup = nounForms({ Beste: { entry: true, lemmas: [] } });
    await preferWrittenNouns(words, { nounForms: lookup, entryWords: none });
    expect(lookup).toHaveBeenCalledWith(["Beste"]);
    expect(words[1]!.lemma).toBe("Beste");
    expect(words[0]!.lemma).toBe("der");
  });

  it("keeps spaCy's lemma when the written form is listed as one of its forms, even with its own entry", async () => {
    const words = noun("Tage", "Tag");
    await preferWrittenNouns(words, { entryWords: none, nounForms: nounForms({ Tage: { entry: true, lemmas: ["Tag"] } }) });
    expect(words[1]!.lemma).toBe("Tag");
  });

  it("takes the only lemma a form belongs to, and keeps spaCy's when there are several", async () => {
    const jacke = noun("Jacken", "Jacken");
    await preferWrittenNouns(jacke, { entryWords: none, nounForms: nounForms({ Jacken: { entry: false, lemmas: ["Jacke"] } }) });
    expect(jacke[1]!.lemma).toBe("Jacke");
    const weisen = noun("Weisen", "Weisen");
    await preferWrittenNouns(weisen, { entryWords: none, nounForms: nounForms({ Weisen: { entry: false, lemmas: ["Weise", "Weiser"] } }) });
    expect(weisen[1]!.lemma).toBe("Weisen");
  });

  it("keeps spaCy's lemma when it is an entry of another part of speech", async () => {
    const words = noun("Sagen", "sagen");
    await preferWrittenNouns(words, {
      nounForms: nounForms({ Sagen: { entry: false, lemmas: ["Sage"] } }),
      entryWords: async () => new Set(["sagen"]),
    });
    expect(words[1]!.lemma).toBe("sagen");
  });

  it("keeps the spaCy lemma when the dictionary knows nothing", async () => {
    const words = noun("Beste!", "Gute");
    await preferWrittenNouns(words, { nounForms: async () => new Map(), entryWords: none });
    expect(words[1]!.lemma).toBe("Gute");
  });

  it("skips the lookup without nouns", async () => {
    const lookup = nounForms({});
    await preferWrittenNouns([{ i: 0, text: "und", start_ms: 0, lemma: "und", pos: "CCONJ" }], { nounForms: lookup, entryWords: none });
    expect(lookup).not.toHaveBeenCalled();
  });

  it("is applied by analyseLines before the lemmas are counted", async () => {
    const analysed = await analyseLines(lines(), spacy, lexicon({ nouns: { Kaffee: { entry: true, lemmas: [] } } }));
    expect(analysed.flatMap((l) => l.words).find((w) => w.text === "Kaffee?")!.lemma).toBe("Kaffee");
  });
});

describe("dictionary corrections", () => {
  const verbs = ["müssen", "anfangen", "fangen", "freuen", "anfühlen", "einzugießen"];

  it("replaces a verb lemma the dictionary doesn't know with the form's only lemma", async () => {
    expect(
      await lemmasAfter([["Ich", "ich", "PRON", "sb", 1], ["muss", "mussen", "VERB", "ROOT", 1]], {
        headwords: { verb: verbs },
        forms: { verb: { muss: "müssen" } },
      }),
    ).toEqual(["ich", "müssen"]);
  });

  it("lemmatises participles and zu-infinitives, also capitalised", async () => {
    expect(
      await lemmasAfter([["Angefühlt", "angefühlt", "VERB", "ROOT", 0], ["hat", "haben", "AUX", "aux", 0]], {
        headwords: { verb: [...verbs, "haben"] },
        forms: { verb: { angefühlt: "anfühlen" } },
      }),
    ).toEqual(["anfühlen", "haben"]);
  });

  it("keeps a lemma that is a headword, and one whose form is ambiguous or unknown", async () => {
    expect(
      await lemmasAfter(
        [["gerne", "gerne", "ADV", "mo", 1], ["weiß", "weißen", "VERB", "ROOT", 1], ["eh", "ehh", "ADV", "mo", 1]],
        { headwords: { adv: ["gerne"], verb: ["wissen", "weißen"] }, forms: { adv: { gerne: "gern" } } },
      ),
    ).toEqual(["gerne", "weißen", "ehh"]);
  });

  it("corrects adjectives against adjective forms only", async () => {
    expect(
      await lemmasAfter([["schönste", "schönst", "ADJ", "ROOT", 0]], {
        forms: { adj: { schönste: "schön" }, verb: { schönste: "schönen" } },
      }),
    ).toEqual(["schön"]);
  });

  it("keeps a lemma that is an entry of another part of speech", async () => {
    expect(
      await lemmasAfter([["Danke", "danke", "VERB", "ROOT", 0]], {
        headwords: { verb: verbs },
        forms: { verb: { danke: "danken" } },
        entries: ["danke"],
      }),
    ).toEqual(["danke"]);
  });

  it("checks adverbs and adjectives against both, so an adverbial adjective keeps its lemma", async () => {
    expect(
      await lemmasAfter([["später", "spät", "ADV", "ROOT", 0]], {
        headwords: { adj: ["spät"], adv: ["später"] },
        forms: { adj: { später: "spät" }, adv: { später: "später" } },
      }),
    ).toEqual(["spät"]);
    expect(
      await lemmasAfter([["meisten", "Meisten", "ADV", "ROOT", 0]], {
        forms: { adj: { meisten: "meiste" }, adv: { meisten: "meistens" } },
      }),
    ).toEqual(["Meisten"]);
  });

  it("joins a particle only when the joined word is a dictionary verb", async () => {
    const sentence: [string, string, string, string, number][] = [
      ["Ich", "ich", "PRON", "sb", 1],
      ["freue", "freuen", "VERB", "ROOT", 1],
      ["mich", "ich", "PRON", "oa", 1],
      ["voll", "voll", "ADV", "svp", 1],
    ];
    const lemmas = await lemmasAfter(sentence, { headwords: { verb: verbs } });
    expect(lemmas).toEqual(["ich", "freuen", "ich", "voll"]);
    const split = oneSentence(sentence);
    const [line] = await analyseLines(split.lines, split.spacy, lexicon({ headwords: { verb: verbs } }));
    expect(line!.words[3]!.particle_of).toBeUndefined();
  });

  it("corrects the verb before checking the join", async () => {
    expect(
      await lemmasAfter([["Ich", "ich", "PRON", "sb", 1], ["muss", "mussen", "VERB", "ROOT", 1], ["raus", "raus", "ADV", "svp", 1]], {
        headwords: { verb: verbs },
        forms: { verb: { muss: "müssen" } },
      }),
    ).toEqual(["ich", "müssen", "raus"]);
    expect(
      await lemmasAfter([["Ich", "ich", "PRON", "sb", 1], ["muss", "mussen", "VERB", "ROOT", 1], ["raus", "raus", "ADV", "svp", 1]], {
        headwords: { verb: [...verbs, "rausmüssen"] },
        forms: { verb: { muss: "müssen" } },
      }),
    ).toEqual(["ich", "rausmüssen", "rausmüssen"]);
  });

  it("joins every particle and corrects nothing without an imported dictionary", async () => {
    expect(
      await lemmasAfter([["Ich", "ich", "PRON", "sb", 1], ["muss", "mussen", "VERB", "ROOT", 1], ["raus", "raus", "ADV", "svp", 1]], null),
    ).toEqual(["ich", "rausmussen", "rausmussen"]);
  });

  it("still joins anfangen with the dictionary", async () => {
    const [first, second] = await analyseLines(lines(), spacy, lexicon({ headwords: { verb: verbs } }));
    expect(first!.words[1]!.lemma).toBe("anfangen");
    expect(second!.words[0]).toMatchObject({ lemma: "anfangen", particle_of: 1 });
  });
});
