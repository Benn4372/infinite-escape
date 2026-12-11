import type { Clue, Room } from '../core/types';
import { MotifIcon } from './Locks';
import { SlideArt } from './Things';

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
    case 'slide':
      return (
        <span class="clue slide" aria-label={clue.layer === 'pictures' ? 'A glass slide etched with small pictures' : 'A glass slide etched with colored rings'}>
          <svg width="150" height="96" viewBox="0 0 150 96" aria-hidden="true">
            <SlideArt marks={clue.marks} layers={[clue.layer]} x={75} y={48} w={144} h={90} />
          </svg>
        </span>
      );
    case 'time':
      return null;
  }
}

/** Two glass slides laid one on the other: every picture sits in its ring. */
export function SlidePair({ a, b }: { a: Clue; b: Clue }) {
  if (a.kind !== 'slide' || b.kind !== 'slide') return null;
  const label = a.marks
    .filter((m) => m.motif && m.ring)
    .map((m) => `a ${m.motif} in a ${m.ring} ring`)
    .join(', ');
  return (
    <span class="clue slide pair" aria-label={`Two glass slides laid together: ${label}, and a sun outside the rings`}>
      <svg width="210" height="134" viewBox="0 0 210 134" aria-hidden="true">
        <SlideArt marks={a.marks} layers={[a.layer]} x={101} y={65} w={198} h={124} />
        <SlideArt marks={b.marks} layers={[b.layer]} x={109} y={69} w={198} h={124} top />
      </svg>
    </span>
  );
}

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
