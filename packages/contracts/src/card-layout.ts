import { z } from "zod";

export const CARD_SECTIONS = ["clip", "sentence", "translation", "meanings", "grammar", "note", "example"] as const;

export const CardSection = z.enum(CARD_SECTIONS);

export type CardSection = z.infer<typeof CardSection>;

export const CARD_SECTION_SIDE: Record<CardSection, "front" | "back"> = {
  clip: "front",
  sentence: "front",
  translation: "back",
  meanings: "back",
  grammar: "back",
  note: "back",
  example: "back",
};

export const CardLayout = z
  .array(z.object({ section: CardSection, shown: z.boolean() }))
  .refine(
    (rows) => rows.length === CARD_SECTIONS.length && new Set(rows.map((row) => row.section)).size === CARD_SECTIONS.length,
    { message: "List every section exactly once" },
  );

export type CardLayout = z.infer<typeof CardLayout>;

const DEFAULT_ORDER: CardSection[] = ["clip", "sentence", "grammar", "translation", "note", "meanings", "example"];

export const DEFAULT_CARD_LAYOUT: CardLayout = DEFAULT_ORDER.map((section) => ({ section, shown: section !== "example" }));

export function cardLayoutOf(value: unknown): CardLayout | null {
  const parsed = CardLayout.safeParse(value);
  return parsed.success ? parsed.data : null;
}
