import type { NounLexicon } from "../processing/analyse/analyse";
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

export function dictionaryNounLexicon(
  dictionary: Pick<DictionaryRepository, "isImported" | "nounLemmas">,
  language = DICTIONARY_LANGUAGE,
): NounLexicon {
  return {
    async nounLemmas(forms) {
      if (!(await dictionary.isImported(language))) return new Map();
      return dictionary.nounLemmas(language, forms);
    },
  };
}
