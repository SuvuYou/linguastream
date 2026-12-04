import type { ReadAlongStyle } from "@linguastream/contracts";

const UNDERLINE = {
  subtitle: "underline decoration-[var(--spoken)] decoration-[3px] underline-offset-[8px] [text-decoration-skip-ink:none]",
  transcript: "underline decoration-[var(--spoken)] decoration-2 underline-offset-[5px] [text-decoration-skip-ink:none]",
} as const;

export type ReadAlongPlace = keyof typeof UNDERLINE;

export function spokenClass(style: ReadAlongStyle, place: ReadAlongPlace): string {
  switch (style) {
    case "highlighter":
      return "rounded-[4px] bg-(color:--spoken)/25 text-inherit";
    case "fill":
      return "bg-transparent text-(color:--spoken)";
    case "focus":
      return "";
    default:
      return UNDERLINE[place];
  }
}

export const FOCUS_FADE = "transition-opacity duration-150 motion-reduce:transition-none";

export function dimmed(style: ReadAlongStyle, spoken: number, n: number): boolean {
  return style === "focus" && spoken >= 0 && n !== spoken;
}
