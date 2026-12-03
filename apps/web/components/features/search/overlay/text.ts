import type { SearchMatch, SearchScope } from "@linguastream/contracts";

export const SEARCH_DEBOUNCE_MS = 250;

export const SECTIONS: Record<SearchMatch, string> = {
  word: "In your videos",
  phrase: "Exact phrase",
  words: "All the words",
  translation: "In your translation",
};

export const SCOPES: [SearchScope, string][] = [
  ["original", "Original"],
  ["translation", "Translation"],
  ["both", "Both"],
];

export const WHERE: Record<SearchScope, string> = {
  original: "in your videos",
  translation: "in your translations",
  both: "in your videos or translations",
};

export const HINTS: Record<SearchScope, string> = {
  original: "Type a word or phrase. One word finds all its forms; a phrase finds it as written, then with the words apart.",
  translation: "Type a word or phrase in your language to find it in your translations.",
  both: "Type a word or phrase. Matches in the videos come first, then matches in your translations.",
};
