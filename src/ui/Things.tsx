// Small drawings of things she can pick up: keys, tools, notes.

import type { Clue, ItemDef } from '../core/types';
import { LAB } from './theme';

const st = { stroke: LAB.dark, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } as const;

export function ItemArt({ item, x, y, s = 1 }: { item: ItemDef; x: number; y: number; s?: number }) {
  const t = `translate(${x} ${y}) scale(${s})`;
  if (item.kind === 'screwdriver') {
    return (
      <g transform={t} aria-hidden="true">
        <rect x="-40" y="-9" width="34" height="18" rx="6" fill={LAB.mid} {...st} />
        <rect x="-6" y="-3" width="46" height="6" fill={LAB.light} {...st} />
      </g>
    );
  }
  if (item.kind === 'crowbar') {
    return (
      <g transform={t} aria-hidden="true">
        <path d="M-46 6 L36 6 q10 0 10 -10 l-6 -6" fill="none" stroke={LAB.dark} stroke-width="9" stroke-linecap="round" />
      </g>
    );
  }
  // Keys differ in look so two keys are easy to tell apart.
  const long = item.name.includes('long') ? 14 : 0;
  const bent = item.name.includes('bent');
  return (
    <g transform={t} aria-hidden="true">
      <circle cx="-26" cy="0" r={item.name.includes('heavy') ? 15 : 11} fill={item.name.includes('tarnished') ? LAB.mid : LAB.light} {...st} />
      <path d={`M-14 0 H${24 + long}${bent ? ' l8 8' : ''}`} fill="none" stroke={LAB.dark} stroke-width="6" />
      <path d={`M${12 + long} 0 v9 M${20 + long} 0 v6`} stroke={LAB.dark} stroke-width="5" />
    </g>
  );
}

export function NoteArt({ clue, x, y, s = 1 }: { clue: Clue; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`} aria-hidden="true">
      <rect x="-30" y="-22" width="60" height="44" fill={LAB.light} {...st} />
      {clue.kind === 'symbols' ? (
        <text x="0" y="6" text-anchor="middle" font-size="16" fill={LAB.dark}>{clue.symbols.join('')}</text>
      ) : (
        [-10, -2, 6, 14].map((ly) => <line key={ly} x1="-20" x2="20" y1={ly} y2={ly} stroke={LAB.mid} stroke-width="3" />)
      )}
    </g>
  );
}
