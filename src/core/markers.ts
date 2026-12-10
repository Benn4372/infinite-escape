import type { OrderRule, PropColor } from './types';

// Count puzzles tie keypad slots to colored props. Every color also has its own
// shape and name, so no clue relies on color alone.
export interface ColorDef {
  name: PropColor;
  /** Drawn color, checked for 3:1 contrast on the lab palette's light and wall. */
  hex: string;
  /** Glyph shown on the keypad slot and matching the prop's shape. */
  glyph: string;
  /** Lab prop of this color. */
  prop: string;
}

export const COLORS: ColorDef[] = [
  { name: 'red', hex: '#B3261E', glyph: '●', prop: 'round flask' },
  { name: 'blue', hex: '#1D5FA8', glyph: '■', prop: 'square jar' },
  { name: 'green', hex: '#2E6B31', glyph: '▲', prop: 'tall bottle' },
  { name: 'yellow', hex: '#946600', glyph: '★', prop: 'star-labelled tin' },
];

export function colorDef(c: PropColor): ColorDef {
  const d = COLORS.find((x) => x.name === c);
  if (!d) throw new Error(`unknown color ${c}`);
  return d;
}

/**
 * Symbol sets for legend puzzles. A room can hold one legend per set; a note
 * only decodes with the chart of its own set, so pairs are never ambiguous.
 */
export const LEGEND_SETS: string[][] = [
  // Plain letters: readable at any size and in every font (astronomical signs looked alike and can render as emoji on phones).
  ['B', 'D', 'F', 'H', 'K', 'M', 'P', 'R', 'T', 'W'],
  ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ', 'λ', 'μ'],
];

export const FRAME_TEXT: Record<'black' | 'white' | 'double', string> = {
  black: 'black-framed',
  white: 'white-framed',
  double: 'double-framed',
};

export const ORDER_RULE_TEXT: Record<OrderRule, string> = {
  'small-to-large': 'from the smallest to the largest',
  'large-to-small': 'from the largest to the smallest',
  'high-to-low': 'from the one hung highest to the one hung lowest',
  'low-to-high': 'from the one hung lowest to the one hung highest',
};

/** Key looks. A key's name never says which lock it opens. */
export const KEY_NAMES = ['small key', 'heavy key', 'bent key', 'long key', 'tarnished key', 'flat key'];

/** Tools and the fixtures they work on. One of each per room. */
export const TOOLS = [
  { kind: 'screwdriver', name: 'screwdriver', fixture: 'screws' },
  { kind: 'crowbar', name: 'crowbar', fixture: 'nails' },
] as const;
