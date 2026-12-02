export interface PreviewToken {
  text: string;
  lemma: string | null;
}

export const PREVIEW_SENTENCES: Record<string, PreviewToken[]> = {
  de: [
    ["Heute", "heute"],
    ["zeige", "zeigen"],
    ["ich", "ich"],
    ["euch,", "ihr"],
    ["wie", "wie"],
    ["man", "man"],
    ["in", "in"],
    ["Hamburg", null],
    ["richtig", "richtig"],
    ["frühstückt.", "frühstücken"],
    ["Ehrlich", "ehrlich"],
    ["gesagt", "sagen"],
    ["hatte", "haben"],
    ["ich", "ich"],
    ["keine", "kein"],
    ["Ahnung,", "Ahnung"],
    ["was", "was"],
    ["mich", "ich"],
    ["erwartet.", "erwarten"],
    ["Man", "man"],
    ["sollte", "sollen"],
    ["es", "es"],
    ["unbedingt", "unbedingt"],
    ["warm", "warm"],
    ["essen.", "essen"],
  ].map(([text, lemma]) => ({ text: text!, lemma: lemma ?? null })),
};
