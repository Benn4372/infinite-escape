import type { Clue, Room } from '../core/types';
import { MotifIcon } from './Locks';

/** A clue as HTML, for the notes tray: picture cards are drawn, never described. */
export function ClueText({ clue }: { clue: Clue; room?: Room }) {
  switch (clue.kind) {
    case 'herring':
      return <span class="clue herring">{clue.text}</span>;
    case 'card':
      return (
        <span class="clue card" aria-label="A small picture card with a number">
          <svg width="56" height="40" viewBox="0 0 56 40" aria-hidden="true">
            <rect x="1" y="1" width="54" height="38" rx="3" fill="#F6F0DE" stroke="#B9A57A" stroke-width="2" />
            <MotifIcon motif={clue.motif} x={22} y={20} r={11} color="#5A4A33" />
            <text x="47" y="34" text-anchor="middle" font-size="11" font-weight="700" fill="#2B2118">{clue.digit}</text>
          </svg>
        </span>
      );
    case 'time':
      return null;
  }
}

/** A clue drawn in the close-up on whatever holds it. */
export function ClueSvg({ clue, x, y, size = 30 }: { clue: Clue; x: number; y: number; size?: number }) {
  switch (clue.kind) {
    case 'herring':
      return <text x={x} y={y} text-anchor="middle" font-size={size * 0.8} fill="#2B2118">{clue.text}</text>;
    case 'card':
      return <text x={x} y={y} text-anchor="middle" font-size={size} font-weight="700" fill="#2B2118">{clue.digit}</text>;
    case 'time':
      return null;
  }
}
