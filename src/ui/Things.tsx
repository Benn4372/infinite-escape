// Things she can pick up, drawn in the same painted style as the locks.
// A key's bow is shaped like the emblem on the lock it opens: nothing is labelled.

import type { Clue, ItemDef } from '../core/types';
import { EmblemShape, HandleArt, MotifIcon } from './Locks';

const rim = '#4A3410';

export function ItemArt({ item, x, y, s = 1 }: { item: ItemDef; x: number; y: number; s?: number }) {
  const t = `translate(${x} ${y}) scale(${s})`;
  if (item.kind === 'screwdriver') {
    return (
      <g transform={t} aria-hidden="true">
        <rect x="-42" y="-9" width="36" height="18" rx="7" fill="#A63A24" stroke="#5A1E10" stroke-width="2" />
        <rect x="-38" y="-6" width="26" height="4" rx="2" fill="#E9917A" opacity="0.6" />
        <rect x="-6" y="-3" width="44" height="6" rx="2" fill="url(#g-steel)" stroke="#3E4648" stroke-width="1" />
      </g>
    );
  }
  if (item.kind === 'crowbar') {
    return (
      <g transform={t} aria-hidden="true">
        <path d="M-46 8 L34 8 q12 0 12 -12 l-7 -7" fill="none" stroke="#3E4648" stroke-width="10" stroke-linecap="round" />
        <path d="M-46 8 L34 8 q12 0 12 -12 l-7 -7" fill="none" stroke="url(#g-steel)" stroke-width="6" stroke-linecap="round" />
      </g>
    );
  }
  if (item.kind === 'handle') return <HandleArt x={x} y={y} s={1.3 * s} />;
  const long = item.name.includes('long') ? 10 : 0;
  return (
    <g transform={t} aria-hidden="true">
      <path d={`M-12 0 H${26 + long}`} stroke={rim} stroke-width="8" stroke-linecap="round" />
      <path d={`M-12 0 H${26 + long}`} stroke="url(#g-brass)" stroke-width="5" stroke-linecap="round" />
      <path d={`M${14 + long} 2 v9 h5 v-9 M${22 + long} 2 v6`} stroke={rim} stroke-width="3" fill="url(#g-brass)" />
      {/* The bow is the shape engraved on the lock this key opens. */}
      {item.emblem ? <EmblemShape emblem={item.emblem} x={-26} y={0} r={15} fill="url(#g-brass)" stroke={rim} /> : <circle cx="-26" cy="0" r="12" fill="url(#g-brass)" stroke={rim} stroke-width="2" />}
    </g>
  );
}

/** A picture card or scrap of paper, lying where it was found. */
export function NoteArt({ clue, x, y, s = 1 }: { clue: Clue; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`} aria-hidden="true">
      <rect x="-32" y="-23" width="64" height="46" rx="3" fill="#F6F0DE" stroke="#B9A57A" stroke-width="2" />
      {clue.kind === 'card' ? (
        <>
          <MotifIcon motif={clue.motif} x={-6} y={0} r={13} color="#5A4A33" />
          <text x="20" y="16" text-anchor="middle" font-size="13" font-weight="700" fill="#2B2118">{clue.digit}</text>
        </>
      ) : (
        [-10, -2, 6, 14].map((ly) => <line key={ly} x1="-22" x2="22" y1={ly} y2={ly} stroke="#B9A57A" stroke-width="3" />)
      )}
    </g>
  );
}
