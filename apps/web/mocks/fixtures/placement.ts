import type { PlacementBands } from "@linguastream/contracts";

/** Invented bands in the shape of GET /api/placement (change 042). */
export const mockPlacementBands: PlacementBands = {
  language: "de",
  current_rank: null,
  bands: [
    { from_rank: 1, to_rank: 100, coverage: 0.48, sample: ["und", "nicht", "haben", "werden", "können", "gut"] },
    { from_rank: 101, to_rank: 300, coverage: 0.58, sample: ["Stadt", "Frage", "zeigen", "warten", "leicht", "bisschen"] },
    { from_rank: 301, to_rank: 600, coverage: 0.64, sample: ["anfangen", "erklären", "Wetter", "ruhig", "bezahlen", "Hafen"] },
    { from_rank: 601, to_rank: 1000, coverage: 0.68, sample: ["erwarten", "Erfahrung", "vorschlagen", "Gegend", "ehrlich", "Ahnung"] },
    { from_rank: 1001, to_rank: 2000, coverage: 0.75, sample: ["unbedingt", "umrühren", "Rücksicht", "sparsam", "Wecker", "zögern"] },
    { from_rank: 2001, to_rank: 4000, coverage: 0.81, sample: ["ausrichten", "verzichten", "Andrang", "Laune", "beiläufig", "Strömung"] },
    { from_rank: 4001, to_rank: 8000, coverage: 0.86, sample: ["Gemütlichkeit", "vergeuden", "Gepflogenheit", "zaghaft", "Wehmut", "erschöpfend"] },
  ],
  preview: [
    ["Heute", 160], ["zeige", 240], ["ich", 4], ["euch,", 120], ["wie", 30], ["man", 25], ["in", 6],
    ["Hamburg", null], ["richtig", 310], ["frühstückt.", 9800], ["Ehrlich", 1400], ["gesagt", 90],
    ["hatte", 3], ["ich", 4], ["keine", 70], ["Ahnung,", 1600], ["was", 12], ["mich", 4], ["erwartet.", 700],
    ["Man", 25], ["sollte", 60], ["es", 8], ["unbedingt", 1300], ["warm", 900], ["essen.", 420],
  ].map(([text, rank]) => ({ text: text as string, rank: rank as number | null })),
};
