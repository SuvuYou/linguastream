import type { LemmaLexicon } from "../processing/analyse/analyse";
import type { VerbLexicon } from "../processing/normalise/join-rule";
import { DICTIONARY_LANGUAGE, type DictionaryRepository } from "./dictionary.repository";

export function dictionaryVerbLexicon(
  dictionary: Pick<DictionaryRepository, "isImported" | "canBeVerb">,
  language = DICTIONARY_LANGUAGE,
): VerbLexicon {
  return {
    async canBeVerb(form) {
      if (!(await dictionary.isImported(language))) return true;
      return dictionary.canBeVerb(language, form);
    },
  };
}

export function dictionaryLemmaLexicon(
  dictionary: Pick<DictionaryRepository, "isImported" | "nounForms" | "entryWords" | "headwords" | "formLemmas">,
  language = DICTIONARY_LANGUAGE,
): LemmaLexicon {
  return {
    async nounForms(forms) {
      if (!(await dictionary.isImported(language))) return new Map();
      return dictionary.nounForms(language, forms);
    },
    async entryWords(words) {
      if (!(await dictionary.isImported(language))) return new Set();
      return dictionary.entryWords(language, words);
    },
    async headwords(pos, words) {
      if (!(await dictionary.isImported(language))) return null;
      return dictionary.headwords(language, pos, words);
    },
    async formLemmas(pos, forms) {
      if (!(await dictionary.isImported(language))) return new Map();
      return dictionary.formLemmas(language, pos, forms);
    },
  };
}
