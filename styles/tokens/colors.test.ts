import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("styles/tokens/colors.css", "utf8");
/** Resolves a token (following var() chains) to a hex colour. */
function colour(name: string): string {
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1].trim();
  if (!value) throw new Error(`No token --${name}`);
  const alias = /^var\(--([\w-]+)\)$/.exec(value);
  return alias ? colour(alias[1]) : value;
}
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}
function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(colour(foreground)), luminance(colour(background))].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** WCAG 2.2 AA: 4.5:1 for text, 3:1 for borders, focus rings and other UI parts. */
describe("colour token contrast", () => {
  const text: [string, string][] = [
    ["color-text-primary", "color-bg-canvas"],
    ["color-text-secondary", "color-bg-canvas"],
    ["color-text-secondary", "color-bg-subtle"],
    ["color-text-secondary", "color-bg-muted"],
    ["color-link", "color-bg-canvas"],
    ["color-action-primary-fg", "color-action-primary-bg"],
    ["color-action-accent-fg", "color-action-accent-bg"],
    ["color-success-fg", "color-success-bg"],
    ["color-success-fg", "color-bg-canvas"],
    ["color-warning-fg", "color-warning-bg"],
    ["color-danger-fg", "color-danger-bg"],
    ["color-danger-fg", "color-bg-canvas"],
    ["color-info-fg", "color-info-bg"],
    ["color-type-button-fg", "color-type-button-bg"],
    ["color-type-checkbox-fg", "color-type-checkbox-bg"],
    ["color-type-reorder-fg", "color-type-reorder-bg"],
    ["color-type-range-fg", "color-type-range-bg"],
    ["color-type-typeanswer-fg", "color-type-typeanswer-bg"],
    ["color-type-music-fg", "color-type-music-bg"],
    ["color-type-info-fg", "color-type-info-bg"],
    ["color-brand-badge-fg", "color-brand-badge"],
  ];
  it.each(text)("%s on %s is at least 4.5:1", (foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([["color-border-control", "color-bg-canvas"], ["color-focus-ring", "color-bg-canvas"]])("%s on %s is at least 3:1", (foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(3);
  });
});
