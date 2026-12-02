import { describe, expect, it, vi } from "vitest";
import { dictionaryLemmaLexicon, dictionaryVerbLexicon } from "./verb-lexicon";

describe("dictionaryVerbLexicon", () => {
  it("asks the form index once the dictionary is imported", async () => {
    const dictionary = { isImported: vi.fn(async () => true), canBeVerb: vi.fn(async (_l: string, f: string) => f === "geht") };
    const lexicon = dictionaryVerbLexicon(dictionary);
    expect(await lexicon.canBeVerb("geht")).toBe(true);
    expect(await lexicon.canBeVerb("und")).toBe(false);
    expect(dictionary.canBeVerb).toHaveBeenCalledWith("de", "und");
  });

  it("keeps every full stop while there's no dictionary", async () => {
    const dictionary = { isImported: vi.fn(async () => false), canBeVerb: vi.fn(async () => false) };
    expect(await dictionaryVerbLexicon(dictionary).canBeVerb("und")).toBe(true);
    expect(dictionary.canBeVerb).not.toHaveBeenCalled();
  });
});

describe("dictionaryLemmaLexicon", () => {
  const fake = (imported: boolean) => ({
    isImported: vi.fn(async () => imported),
    nounForms: vi.fn(async () => new Map([["Beste", { entry: true, lemmas: [] }]])),
    entryWords: vi.fn(async () => new Set(["danke"])),
    headwords: vi.fn(async () => new Set(["müssen"])),
    formLemmas: vi.fn(async () => new Map([["muss", "müssen"]])),
  });

  it("asks the dictionary in its language", async () => {
    const dictionary = fake(true);
    const lexicon = dictionaryLemmaLexicon(dictionary);
    expect(await lexicon.nounForms(["Beste"])).toEqual(new Map([["Beste", { entry: true, lemmas: [] }]]));
    expect(await lexicon.headwords(["verb"], ["müssen"])).toEqual(new Set(["müssen"]));
    expect(await lexicon.entryWords(["danke"])).toEqual(new Set(["danke"]));
    expect(dictionary.entryWords).toHaveBeenCalledWith("de", ["danke"]);
    expect(await lexicon.formLemmas(["verb"], ["muss"])).toEqual(new Map([["muss", "müssen"]]));
    expect(dictionary.nounForms).toHaveBeenCalledWith("de", ["Beste"]);
    expect(dictionary.headwords).toHaveBeenCalledWith("de", ["verb"], ["müssen"]);
    expect(dictionary.formLemmas).toHaveBeenCalledWith("de", ["verb"], ["muss"]);
  });

  it("knows nothing before the dictionary is imported", async () => {
    const dictionary = fake(false);
    const lexicon = dictionaryLemmaLexicon(dictionary);
    expect((await lexicon.nounForms(["Beste"])).size).toBe(0);
    expect(await lexicon.headwords(["verb"], ["müssen"])).toBeNull();
    expect((await lexicon.entryWords(["danke"])).size).toBe(0);
    expect((await lexicon.formLemmas(["verb"], ["muss"])).size).toBe(0);
    expect(dictionary.nounForms).not.toHaveBeenCalled();
    expect(dictionary.headwords).not.toHaveBeenCalled();
  });
});
