import type { MarkerFamily } from './types';

// Slot markers tie a code clue to one slot of one code lock. Every marker has
// a text name as well as a look, so no clue relies on color alone.

export interface Marker {
  name: string;
  /** Short glyph used in the art and in the keypad. */
  glyph: string;
  /** Theme-independent color for the color family; undefined for others. */
  color?: string;
}

export const MARKERS: Record<MarkerFamily, Marker[]> = {
  color: [
    { name: 'red', glyph: '●', color: '#B3261E' },
    { name: 'blue', glyph: '■', color: '#1D5FA8' },
    { name: 'green', glyph: '▲', color: '#2E7D32' },
    { name: 'yellow', glyph: '★', color: '#946600' },
  ],
  shape: [
    { name: 'circle', glyph: '○' },
    { name: 'square', glyph: '□' },
    { name: 'triangle', glyph: '△' },
    { name: 'diamond', glyph: '◇' },
  ],
  roman: [
    { name: 'I', glyph: 'I' },
    { name: 'II', glyph: 'II' },
    { name: 'III', glyph: 'III' },
    { name: 'IV', glyph: 'IV' },
  ],
};

export const FAMILIES: MarkerFamily[] = ['color', 'shape', 'roman'];

export function marker(family: MarkerFamily, slot: number): Marker {
  const m = MARKERS[family].at(slot);
  if (!m) throw new Error(`No marker for ${family} slot ${slot}`);
  return m;
}

export const KEY_LABELS = ['brass', 'iron', 'silver', 'copper', 'red-tagged', 'blue-tagged'];
