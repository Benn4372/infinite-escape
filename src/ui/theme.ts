// Lab theme palette (visual design doc, "Color"). Every color in the UI comes
// from here; contrast for the allowed pairings is checked in tests/theme.test.ts.

export const LAB = {
  wall: '#C9D3C4',
  mid: '#56676A',
  dark: '#1F2A2C',
  light: '#F2EFE6',
  accent: '#C2410C',
} as const;

export type Palette = typeof LAB;

/** Allowed text pairings: [text, background]. Each must reach 4.5:1. */
export const TEXT_PAIRS: [keyof Palette, keyof Palette][] = [
  ['dark', 'wall'],
  ['dark', 'light'],
  ['light', 'mid'],
];

// Stage geometry: a 16:10 front-on view of one wall.
export const STAGE_W = 1600;
export const STAGE_H = 1000;
export const FLOOR_Y = 820;
export const SLOT_X0 = 230;
export const SLOT_DX = 228;

export function slotCenter(slot: number): number {
  return SLOT_X0 + slot * SLOT_DX;
}
