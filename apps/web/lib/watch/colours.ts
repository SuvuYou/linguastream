import type { SpokenWordColour, SubtitleSwatch, WordColours, WordStatus, WordSwatch } from "@linguastream/contracts";

export const SWATCH_COLOURS: Record<WordSwatch, { bg: string; ink: string; label: string }> = {
  coral: { bg: "#ffb4a3", ink: "#2e201d", label: "Coral" },
  salmon: { bg: "#fc8f7e", ink: "#261512", label: "Salmon" },
  tomato: { bg: "#fb705b", ink: "#261512", label: "Tomato" },
  peach: { bg: "#ffc99a", ink: "#2e2012", label: "Peach" },
  apricot: { bg: "#fbae6a", ink: "#261b12", label: "Apricot" },
  tangerine: { bg: "#fa9842", ink: "#261b12", label: "Tangerine" },
  butter: { bg: "#ffe08a", ink: "#292416", label: "Butter" },
  sunflower: { bg: "#fbd456", ink: "#262112", label: "Sunflower" },
  gold: { bg: "#f9c61f", ink: "#262112", label: "Gold" },
  lime: { bg: "#d4ee9b", ink: "#1f2612", label: "Lime" },
  chartreuse: { bg: "#bbe467", ink: "#1f2612", label: "Chartreuse" },
  leaf: { bg: "#a1da2f", ink: "#1f2612", label: "Leaf" },
  mint: { bg: "#9ee6b8", ink: "#19251d", label: "Mint" },
  jade: { bg: "#71d696", ink: "#122619", label: "Jade" },
  emerald: { bg: "#41c873", ink: "#122619", label: "Emerald" },
  seafoam: { bg: "#98e1d7", ink: "#122623", label: "Seafoam" },
  aqua: { bg: "#61d1c2", ink: "#122623", label: "Aqua" },
  teal: { bg: "#37beac", ink: "#122623", label: "Teal" },
  lavender: { bg: "#cdbffb", ink: "#211b33", label: "Lavender" },
  iris: { bg: "#b79cf7", ink: "#181226", label: "Iris" },
  violet: { bg: "#a380f5", ink: "#181226", label: "Violet" },
  orchid: { bg: "#e5b8f5", ink: "#211226", label: "Orchid" },
  mauve: { bg: "#d994f0", ink: "#211226", label: "Mauve" },
  amethyst: { bg: "#ce75eb", ink: "#211226", label: "Amethyst" },
  rose: { bg: "#f9b4cf", ink: "#2e1a24", label: "Rose" },
  pink: { bg: "#f68ec2", ink: "#26121c", label: "Pink" },
  fuchsia: { bg: "#f36db0", ink: "#26121c", label: "Fuchsia" },
  stone: { bg: "#c9c9cf", ink: "#1e1e22", label: "Stone" },
  silver: { bg: "#a9a9b2", ink: "#1a1a1e", label: "Silver" },
  slate: { bg: "#8d8d9a", ink: "#1a1a1e", label: "Slate" },
};

export const SUBTITLE_EXTRA_COLOURS: Record<Exclude<SubtitleSwatch, WordSwatch>, { bg: string; label: string }> = {
  white: { bg: "#f4f4f5", label: "White" },
  ivory: { bg: "#f5ebd8", label: "Ivory" },
  mist: { bg: "#b4b4bb", label: "Mist" },
  graphite: { bg: "#5a5a63", label: "Graphite" },
  charcoal: { bg: "#2a2a2f", label: "Charcoal" },
  black: { bg: "#08080a", label: "Black" },
  navy: { bg: "#1b2540", label: "Navy" },
  forest: { bg: "#183024", label: "Forest" },
  wine: { bg: "#3a1620", label: "Wine" },
  plum: { bg: "#2a1c3a", label: "Plum" },
  cocoa: { bg: "#33241a", label: "Cocoa" },
  deepsea: { bg: "#10302e", label: "Deep sea" },
};

export function subtitleSwatchColour(id: SubtitleSwatch): { bg: string; label: string } {
  return id in SUBTITLE_EXTRA_COLOURS
    ? SUBTITLE_EXTRA_COLOURS[id as keyof typeof SUBTITLE_EXTRA_COLOURS]
    : SWATCH_COLOURS[id as WordSwatch];
}

export const COLOURED_STATUSES = ["unknown", "learning", "known", "ignored"] as const satisfies readonly WordStatus[];

export const ACCENT = { bg: "#83bae7", label: "Accent" };

export function colourVariables(colours: WordColours, spoken: SpokenWordColour = "accent"): Record<string, string> {
  const vars: Record<string, string> = {};
  if (spoken !== "accent") vars["--spoken"] = SWATCH_COLOURS[spoken].bg;
  for (const status of COLOURED_STATUSES) {
    const swatch = SWATCH_COLOURS[colours[status].swatch];
    vars[`--${status}`] = swatch.bg;
    vars[`--${status}-ink`] = swatch.ink;
  }
  return vars;
}

const BACKGROUND: Record<WordStatus, string> = {
  unknown: "bg-unknown text-unknown-ink",
  learning: "bg-learning text-learning-ink",
  known: "bg-known text-known-ink",
  ignored: "bg-ignored text-ignored-ink",
};

const TEXT: Record<WordStatus, string> = {
  unknown: "text-unknown",
  learning: "text-learning",
  known: "text-known",
  ignored: "text-ignored",
};

export function subtitleColour(status: WordStatus | null, colours: WordColours): string | undefined {
  if (!status || !colours[status].on) return undefined;
  return colours.mode === "background" ? BACKGROUND[status] : TEXT[status];
}

export function transcriptColour(status: WordStatus | null, colours: WordColours): string | undefined {
  return status && colours[status].on ? TEXT[status] : undefined;
}
