// Contrast checks for the lab palette (visual design doc, "Color").
import { describe, expect, it } from 'vitest';
import { COLORS } from '../src/core/markers';
import { LAB, TEXT_PAIRS } from '../src/ui/theme';

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * (c[0] ?? 0) + 0.7152 * (c[1] ?? 0) + 0.0722 * (c[2] ?? 0);
}

export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('lab palette', () => {
  it('text pairings reach 4.5:1', () => {
    for (const [fg, bg] of TEXT_PAIRS) expect(contrast(LAB[fg], LAB[bg])).toBeGreaterThanOrEqual(4.5);
  });

  it('accent reaches 3:1 against the wall', () => {
    expect(contrast(LAB.accent, LAB.wall)).toBeGreaterThanOrEqual(3);
  });

  it('wall and mid are clearly separate steps', () => {
    expect(contrast(LAB.wall, LAB.mid)).toBeGreaterThanOrEqual(3);
  });

  it('count-puzzle colors reach 3:1 on the keypad (light) and are told apart by shape too', () => {
    for (const c of COLORS) expect(contrast(c.hex, LAB.light), c.name).toBeGreaterThanOrEqual(3);
    expect(new Set(COLORS.map((c) => c.glyph)).size).toBe(COLORS.length);
  });
});
