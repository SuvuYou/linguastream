import type { KnownHintSnoozed, ReviewCard, ReviewGraded, ReviewRating } from "@linguastream/contracts";

const id = (n: number) => `0190f3c2-7d1a-7c00-8b00-${String(n).padStart(12, "0")}`;
const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";
const at = (minutes: number) => new Date(Date.UTC(2026, 11, 1, 10, minutes)).toISOString();
const days = (n: number) => new Date(Date.UTC(2026, 11, 1 + n, 10)).toISOString();

const sense = (gloss: string, example: string | null = null, example_en: string | null = null) => ({
  gloss,
  glosses: [gloss],
  tags: [],
  example,
  example_en,
});

const card = (n: number, fields: Partial<ReviewCard> & Pick<ReviewCard, "word">): ReviewCard => ({
  card_id: id(n),
  state: "new",
  due: at(0),
  reps: 0,
  lapses: 0,
  native_language: "en",
  front: null,
  connections: 0,
  gloss: null,
  gloss_language: null,
  entries: [],
  ai: null,
  next: { again: at(1), hard: at(6), good: at(10), easy: days(8) },
  known_hint: null,
  ...fields,
});

export const MOCK_REVIEW_CARDS: ReviewCard[] = [
  card(1, {
    word: { id: id(101), language: "de", lemma: "Hafen", status: "learning", own_translation: null, sense_translations: [], note: null },
    front: {
      id: id(201),
      video_id: VIDEO,
      youtube_video_id: "mock-hamburg",
      video_title: "Ein Tag in Hamburg: Hafen, Fischmarkt und Speicherstadt",
      start_ms: 9605,
      end_ms: 14_085,
      sentence: "Wir fangen am Hafen an, weil es da morgens noch ruhig ist.",
      translation: "We start at the harbour, because it's still quiet there in the morning.",
      pos: "NOUN",
      highlight: ["Hafen"],
      meaning: { entry_word: "Hafen", entry_pos: "noun", sense_index: 0 },
    },
    connections: 2,
    gloss: "harbour, port",
    gloss_language: "en",
    entries: [
      {
        word: "Hafen",
        pos: "noun",
        gender: "m",
        plural: "Häfen",
        flags: [],
        senses: [sense("harbour, port", "Das Schiff liegt im Hafen.", "The ship is in the harbour."), sense("haven, refuge")],
        ipa: ["/ˈhaːfn̩/"],
        syllables: ["Ha", "fen"],
      },
    ],
  }),
  card(2, {
    state: "review",
    reps: 4,
    lapses: 1,
    word: { id: id(102), language: "de", lemma: "anfangen", status: "learning", own_translation: "to start", sense_translations: [], note: "Separable: fängt … an" },
    front: {
      id: id(202),
      video_id: VIDEO,
      youtube_video_id: "mock-hamburg",
      video_title: "Ein Tag in Hamburg: Hafen, Fischmarkt und Speicherstadt",
      start_ms: 9605,
      end_ms: 14_085,
      sentence: "Wir fangen am Hafen an, weil es da morgens noch ruhig ist.",
      translation: "We start at the harbour, because it's still quiet there in the morning.",
      pos: "VERB",
      highlight: ["fangen", "an"],
      meaning: null,
    },
    connections: 1,
    gloss: "to begin, to start",
    gloss_language: "en",
    entries: [
      {
        word: "anfangen",
        pos: "verb",
        gender: null,
        plural: null,
        flags: ["separable"],
        senses: [sense("to begin, to start", "Der Film fängt um acht an.", "The film starts at eight."), sense("to do (with)")],
        ipa: ["/ˈanˌfaŋən/"],
        syllables: ["an", "fan", "gen"],
      },
    ],
    next: { again: at(10), hard: days(30), good: days(64), easy: days(110) },
    known_hint: { streak: 6 },
  }),
  card(3, {
    word: { id: id(103), language: "de", lemma: "Schulterblick", status: "learning", own_translation: null, sense_translations: [], note: null },
    gloss: "shoulder check",
    gloss_language: "en",
    ai: { pos: "noun", gender: "m", gloss: "shoulder check", parts: ["Schulter", "Blick"] },
  }),
];

let queue = [...MOCK_REVIEW_CARDS];
let graded: ReviewCard[] = [];

export function resetMockReview() {
  queue = [...MOCK_REVIEW_CARDS];
  graded = [];
}

export function mockUndo(cardId: string): ReviewGraded | undefined {
  const card = graded.findLast((c) => c.card_id === cardId);
  if (!card) return undefined;
  graded = graded.filter((c) => c !== card);
  if (!queue.includes(card)) queue = [card, ...queue];
  return { card_id: cardId, state: card.state, due: card.due, scheduled_days: 0, due_count: queue.length };
}

export function mockSnoozeKnownHint(cardId: string): KnownHintSnoozed | undefined {
  const card = queue.find((c) => c.card_id === cardId);
  if (!card?.known_hint) return undefined;
  const after = card.known_hint.streak + 3;
  queue = queue.map((c) => (c === card ? { ...c, known_hint: null } : c));
  return { known_hint_after: after };
}

export const mockUpcoming = () => ({ due_count: queue.length + 15 });

export function mockReviewQueue(limit: number) {
  return { cards: queue.slice(0, limit), due_count: queue.length };
}

export function mockGrade(cardId: string, rating: ReviewRating): ReviewGraded | undefined {
  const card = queue.find((c) => c.card_id === cardId);
  if (!card) return undefined;
  const key = (["again", "hard", "good", "easy"] as const)[rating - 1];
  graded.push(card);
  if (rating > 1) queue = queue.filter((c) => c.card_id !== cardId);
  return {
    card_id: cardId,
    state: rating === 1 ? "relearning" : "review",
    due: card.next[key],
    scheduled_days: rating === 1 ? 0 : 3,
    due_count: queue.length,
  };
}

export const MOCK_REVIEW_EXTRA_PLACES: Record<string, ReviewCard["front"][]> = {
  [id(101)]: [
    {
      id: id(203),
      video_id: VIDEO,
      youtube_video_id: "mock-hamburg",
      video_title: "Ein Tag in Hamburg: Hafen, Fischmarkt und Speicherstadt",
      start_ms: 42_000,
      end_ms: 45_500,
      sentence: "Am Hafen gibt es frische Fischbrötchen.",
      translation: "There are fresh fish rolls at the harbour.",
      pos: "NOUN",
      highlight: ["Hafen"],
      meaning: { entry_word: "Hafen", entry_pos: "noun", sense_index: 0 },
    },
  ],
};
