import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(path.join(__dirname, "theme.css"), "utf8");

function tokens(scheme: "dark" | "light"): Record<string, string> {
  const marker = css.indexOf(`color-scheme: ${scheme};`);
  const block = css.slice(css.lastIndexOf("{", marker), css.indexOf("\n}", marker));
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6});/g)].map((m) => [m[1]!, m[2]!]));
}

const DARK = tokens("dark");
const LIGHT = { ...DARK, ...tokens("light") };

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((k) => {
    const c = parseInt(hex.slice(k, k + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

const TEXT = ["foreground", "text-2", "text-3", "accent-text", "unknown-text", "learning-text", "known-text", "ignored-text", "destructive"];
const SURFACES = ["background", "panel", "raised", "card", "popover"];

describe("light theme", () => {
  it("has a light value for every surface and text token it overrides", () => {
    for (const token of [...TEXT, ...SURFACES, "raised-2", "primary", "primary-foreground"]) expect(LIGHT[token], token).toMatch(/^#/);
  });

  it.each(TEXT)("keeps %s readable (WCAG AA 4.5:1) on every surface", (text) => {
    for (const surface of SURFACES) expect(contrast(LIGHT[text]!, LIGHT[surface]!), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps text readable on raised-2 and on the primary colour", () => {
    expect(contrast(LIGHT.foreground!, LIGHT["raised-2"]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LIGHT["text-2"]!, LIGHT["raised-2"]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LIGHT["primary-foreground"]!, LIGHT.primary!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LIGHT["destructive-foreground"]!, LIGHT.destructive!)).toBeGreaterThanOrEqual(4.5);
  });
});
