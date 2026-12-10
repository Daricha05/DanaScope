import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** Contrastes WCAG AA des tokens de src/app/globals.css, en clair et en sombre. */

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");

function tokens(block: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g))
    out[m[1]!] = m[2]!.toLowerCase();
  return out;
}

const lightBlock = css.slice(
  css.indexOf(":root {"),
  css.indexOf("@media (prefers-color-scheme: dark)"),
);
const darkBlock = css.slice(
  css.indexOf("@media (prefers-color-scheme: dark)"),
  css.indexOf("@theme inline"),
);
const light = tokens(lightBlock);
const dark = { ...light, ...tokens(darkBlock) };

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** [texte, fond, minimum] */
const PAIRS: [string, string, number][] = [
  ["ink", "bg", 4.5],
  ["ink", "card-bg", 4.5],
  ["ink", "soft", 4.5],
  ["ink-2", "card-bg", 4.5],
  ["ink-2", "soft", 4.5],
  ["ink-2", "bg", 4.5],
  ["ok", "card-bg", 4.5],
  ["warn", "warn-soft", 4.5],
  ["err", "card-bg", 4.5],
  ["err", "err-soft", 4.5],
  ["brand", "card-bg", 4.5],
  ["ink", "brand-soft", 4.5],
  // Bordures de champ : composant d'interface, 3:1.
  ["line-strong", "card-bg", 3],
  ["line-strong", "bg", 3],
];

describe.each([
  ["clair", light],
  ["sombre", dark],
] as const)("tokens %s", (_name, t) => {
  it.each(PAIRS)("%s sur %s ≥ %d:1", (fg, bg, min) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(min);
  });
});

it("texte sur bouton principal ≥ 4.5:1", () => {
  expect(contrast("#ffffff", light.brand!)).toBeGreaterThanOrEqual(4.5);
  expect(contrast("#0b1120", dark.brand!)).toBeGreaterThanOrEqual(4.5);
});
