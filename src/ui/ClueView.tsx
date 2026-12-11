import type { Clue } from '../core/types';

/** A clue drawn in the close-up on whatever holds it. */
export function ClueSvg({ clue, x, y, size = 30 }: { clue: Clue; x: number; y: number; size?: number }) {
  switch (clue.kind) {
    case 'herring':
      return <text x={x} y={y} text-anchor="middle" font-size={size * 0.8} fill="#2B2118">{clue.text}</text>;
    case 'card':
      return <text x={x} y={y} text-anchor="middle" font-size={size} font-weight="700" fill="#2B2118">{clue.digit}</text>;
    case 'slide':
    case 'time':
      return null;
  }
}
