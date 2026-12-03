import type { OriginalTrackStyle, SubtitleFont, TrackStyle, WordColours } from "@linguastream/contracts";
import type { CSSProperties } from "react";
import { COLOURED_STATUSES, SWATCH_COLOURS, subtitleSwatchColour } from "./colours";

export const FONT_LABELS: Record<SubtitleFont, string> = {
  onest: "Onest",
  inter: "Inter",
  lexend: "Lexend",
};

const FONT_FAMILIES: Record<SubtitleFont, string> = {
  onest: "var(--font-onest), system-ui, sans-serif",
  inter: "var(--font-inter), system-ui, sans-serif",
  lexend: "var(--font-lexend), system-ui, sans-serif",
};

export function subtitleFontSize(size: number): string {
  const fluid = Math.round(((size * 5.4) / 28) * 100) / 100;
  return `clamp(${Math.round(size * 0.6)}px, ${fluid}cqi, ${size}px)`;
}

export function withOpacity(hex: string, percent: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${percent / 100})`;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

export function wordInk(chip: string, light: string, dark: string): string {
  return contrast(chip, light) > contrast(chip, dark) ? light : dark;
}

export function wordInkVariables(colours: WordColours, style: OriginalTrackStyle): Record<string, string> {
  const light = subtitleSwatchColour(style.word_ink_light).bg;
  const dark = subtitleSwatchColour(style.word_ink_dark).bg;
  const vars: Record<string, string> = {};
  for (const status of COLOURED_STATUSES)
    vars[`--${status}-ink`] = wordInk(SWATCH_COLOURS[colours[status].swatch].bg, light, dark);
  return vars;
}

const hex = (swatch: TrackStyle["colour"]) => subtitleSwatchColour(swatch).bg;

function outlineStyle(style: TrackStyle): CSSProperties {
  if (style.outline === "none") return {};
  const colour = hex(style.outline_colour);
  if (style.outline === "shadow")
    return {
      textShadow: `0 1px 3px ${withOpacity(colour, style.outline_opacity)}, 0 0 8px ${withOpacity(colour, Math.round(style.outline_opacity * 0.7))}`,
    };
  return { WebkitTextStroke: `0.14em ${withOpacity(colour, style.outline_opacity)}`, paintOrder: "stroke fill" };
}

export function subtitleStyle(style: TrackStyle): CSSProperties {
  return {
    fontSize: subtitleFontSize(style.size),
    fontFamily: FONT_FAMILIES[style.font],
    fontWeight: style.bold ? 600 : 400,
    color: hex(style.colour),
    backgroundColor: withOpacity(hex(style.background), style.background_opacity),
    ...outlineStyle(style),
  };
}
