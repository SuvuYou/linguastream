import { CARD_SECTION_SIDE, type CardLayout, type CardSection } from "@linguastream/contracts";

export const CARD_SECTION_LABELS: Record<CardSection, string> = {
  clip: "Clip from your video",
  sentence: "German sentence",
  translation: "Translation of the sentence",
  meanings: "All meanings",
  grammar: "Grammar badges",
  note: "Your note",
  example: "Dictionary example",
};

export function shownOn(layout: CardLayout, side: "front" | "back"): CardSection[] {
  return layout.filter((row) => row.shown && CARD_SECTION_SIDE[row.section] === side).map((row) => row.section);
}

export function moveSection(layout: CardLayout, section: CardSection, to: number): CardLayout {
  const from = layout.findIndex((row) => row.section === section);
  if (from < 0 || to < 0 || to >= layout.length || to === from) return layout;
  const next = [...layout];
  const [row] = next.splice(from, 1);
  next.splice(to, 0, row!);
  return next;
}

export function toggleSection(layout: CardLayout, section: CardSection, shown: boolean): CardLayout {
  return layout.map((row) => (row.section === section ? { ...row, shown } : row));
}
