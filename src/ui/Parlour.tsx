// Things of the family who lived here: portraits, the piano, a row of
// numbered volumes, a poster a child scribbled over, a red glass lens and a
// page of sheet music. Drawn in code, in the same painted style as the rest.

import { colorDef } from '../core/markers';
import { PIANO_KEYS, type PropColor } from '../core/types';
import { Glyph } from './Curios';
import type { Box } from './Systems';

const KEYS = PIANO_KEYS;
/** Which white keys have a black key after them (C, D, F, G and A, every octave). */
const BLACK_AFTER = Array.from({ length: KEYS - 1 }, (_, i) => i).filter((i) => [0, 1, 3, 4, 5].includes(i % 7));

/**
 * A portrait in an oval gilt frame: a stern relative, head and shoulders.
 * The eyes look straight out, or (`gaze`) are turned hard to one side.
 */
export function PortraitArt({ b, gaze, variant = 0 }: { b: Box; gaze?: 'L' | 'R'; variant?: number }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const looks = [
    { bg: '#3E4A3A', coat: '#2B2A33', hair: '#5A3E28', skin: '#E3C6A8' },
    { bg: '#4A3A3E', coat: '#3A2A22', hair: '#9A9286', skin: '#E8CBB0' },
    { bg: '#3A4250', coat: '#4A2E2E', hair: '#2B2118', skin: '#D9B898' },
  ][variant % 3] as { bg: string; coat: string; hair: string; skin: string };
  const s = b.w / 110;
  const eyeY = cy - b.h * 0.08;
  const shift = gaze === 'L' ? -2.6 * s : gaze === 'R' ? 2.6 * s : 0;
  return (
    <g>
      <ellipse cx={cx + 3} cy={cy + 4} rx={b.w / 2} ry={b.h / 2} fill="#000" opacity="0.15" />
      <ellipse cx={cx} cy={cy} rx={b.w / 2} ry={b.h / 2} fill="url(#g-brass)" stroke="#4A3410" stroke-width={3 * s} />
      <ellipse cx={cx} cy={cy} rx={b.w / 2 - 9 * s} ry={b.h / 2 - 9 * s} fill={looks.bg} />
      <clipPath id={`portrait-${Math.round(b.x)}-${Math.round(b.y)}`}>
        <ellipse cx={cx} cy={cy} rx={b.w / 2 - 9 * s} ry={b.h / 2 - 9 * s} />
      </clipPath>
      <g clip-path={`url(#portrait-${Math.round(b.x)}-${Math.round(b.y)})`}>
        {/* Shoulders in a dark coat, a white collar. */}
        <ellipse cx={cx} cy={cy + b.h * 0.42} rx={b.w * 0.42} ry={b.h * 0.24} fill={looks.coat} />
        <path d={`M${cx - 9 * s} ${cy + b.h * 0.19} L${cx} ${cy + b.h * 0.27} L${cx + 9 * s} ${cy + b.h * 0.19}`} fill="#EDE6D6" />
        <rect x={cx - 7 * s} y={cy + b.h * 0.08} width={14 * s} height={b.h * 0.12} fill={looks.skin} />
        {/* Head and hair. */}
        <ellipse cx={cx} cy={cy - b.h * 0.06} rx={b.w * 0.2} ry={b.h * 0.19} fill={looks.skin} />
        <path d={`M${cx - b.w * 0.21} ${cy - b.h * 0.08} Q${cx - b.w * 0.2} ${cy - b.h * 0.3} ${cx} ${cy - b.h * 0.27} Q${cx + b.w * 0.2} ${cy - b.h * 0.3} ${cx + b.w * 0.21} ${cy - b.h * 0.08} Q${cx + b.w * 0.12} ${cy - b.h * 0.2} ${cx} ${cy - b.h * 0.21} Q${cx - b.w * 0.12} ${cy - b.h * 0.2} ${cx - b.w * 0.21} ${cy - b.h * 0.08} Z`} fill={looks.hair} />
        {/* Eyes: whites, and dark pupils (turned aside, or looking out). */}
        {[-1, 1].map((side) => (
          <g key={side}>
            <ellipse cx={cx + side * b.w * 0.075} cy={eyeY} rx={4.2 * s} ry={2.6 * s} fill="#F6F0DE" stroke="#5A4232" stroke-width={0.8 * s} />
            <circle cx={cx + side * b.w * 0.075 + shift} cy={eyeY} r={1.9 * s} fill="#1E1812" />
          </g>
        ))}
        <path d={`M${cx - b.w * 0.11} ${eyeY - 5 * s} q${4 * s} ${-2 * s} ${8 * s} 0 M${cx + b.w * 0.03} ${eyeY - 5 * s} q${4 * s} ${-2 * s} ${8 * s} 0`} fill="none" stroke={looks.hair} stroke-width={1.5 * s} />
        <path d={`M${cx} ${eyeY + 2 * s} l${-2 * s} ${8 * s} h${4 * s}`} fill="none" stroke="#B08A6A" stroke-width={1.2 * s} />
        <path d={`M${cx - 6 * s} ${eyeY + 15 * s} q${6 * s} ${2 * s} ${12 * s} 0`} fill="none" stroke="#8A4A3A" stroke-width={1.6 * s} />
      </g>
      <ellipse cx={cx} cy={cy} rx={b.w / 2 - 9 * s} ry={b.h / 2 - 9 * s} fill="none" stroke="#4A3410" stroke-width={1.5 * s} />
    </g>
  );
}

/** Where a piano's keys are, drawn in `b`. */
export function keyboardOf(b: Box): Box {
  return { x: b.x + b.w * 0.08, y: b.y + b.h * 0.5, w: b.w * 0.84, h: b.h * 0.14 };
}

/** The compartment under a piano's top lid, where something can be kept. */
export function pianoLidOf(b: Box): Box {
  return { x: b.x + b.w * 0.12, y: b.y + b.h * 0.06, w: b.w * 0.76, h: b.h * 0.2 };
}

/**
 * Eight white keys with their black keys. Dusty keys are grey with grit;
 * clean ones, where someone has played, shine white with a smudge of a
 * fingertip. `pressed` lights a key while it is held down.
 */
export function Keyboard({ k, clean = [], pressed, onKey }: { k: Box; clean?: number[]; pressed?: number | null; onKey?: (i: number) => void }) {
  const kw = k.w / KEYS;
  return (
    <g>
      <rect x={k.x - 2} y={k.y - 2} width={k.w + 4} height={k.h + 4} fill="#1E1410" />
      {Array.from({ length: KEYS }, (_, i) => {
        const x = k.x + kw * i;
        const isClean = clean.includes(i);
        const key = (
          <g>
            <rect x={x + 0.5} y={k.y} width={kw - 1} height={k.h} rx={kw * 0.06} fill={pressed === i ? '#FFF4C8' : isClean ? '#FBF8F0' : '#CFC6B4'} stroke="#6E6658" stroke-width={Math.max(0.6, kw * 0.02)} />
            {!isClean &&
              [0.2, 0.45, 0.7, 0.85].map((f, j) => <circle key={j} cx={x + kw * (0.25 + 0.5 * ((j * 37 + i * 13) % 10) / 10)} cy={k.y + k.h * f} r={Math.max(0.5, kw * 0.03)} fill="#8A8070" opacity="0.6" />)}
            {isClean && <ellipse cx={x + kw / 2} cy={k.y + k.h * 0.8} rx={kw * 0.2} ry={k.h * 0.07} fill="#B8AE9C" opacity="0.5" />}
          </g>
        );
        if (!onKey) return <g key={i}>{key}</g>;
        return (
          <g
            key={i}
            class="hotspot"
            role="button"
            tabIndex={0}
            aria-label={`${isClean ? 'Clean' : 'Dusty'} key, ${i + 1} from the left. Play it.`}
            onClick={(e) => {
              e.stopPropagation();
              onKey(i);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onKey(i);
              }
            }}
          >
            {key}
          </g>
        );
      })}
      {BLACK_AFTER.map((i) => (
        <rect key={`b${i}`} x={k.x + kw * (i + 1) - kw * 0.3} y={k.y} width={kw * 0.6} height={k.h * 0.6} rx={kw * 0.05} fill="#1E1812" pointer-events="none" />
      ))}
    </g>
  );
}

/** An upright piano in dark wood. Its top lid lifts once the tune is played, showing a compartment. */
export function PianoArt({ b, clean, open, fresh }: { b: Box; clean?: number[]; open: boolean; fresh?: boolean }) {
  const k = keyboardOf(b);
  const lid = pianoLidOf(b);
  const wood = '#4A2C1C';
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 3} rx={b.w * 0.5} ry={8} fill="#000" opacity="0.2" />
      {/* Body, with the music stand above the keys. */}
      <rect x={b.x} y={b.y + b.h * 0.04} width={b.w} height={b.h * 0.5} rx={4} fill={wood} stroke="#24140C" stroke-width="3" />
      <rect x={b.x} y={b.y + b.h * 0.04} width={b.w} height={b.h * 0.5} filter="url(#g-grain)" opacity="0.4" />
      <rect x={b.x + b.w * 0.1} y={b.y + b.h * 0.3} width={b.w * 0.8} height={b.h * 0.16} rx={3} fill="#5A3624" stroke="#24140C" stroke-width="2" />
      {[0.3, 0.7].map((f) => <circle key={f} cx={b.x + b.w * f} cy={b.y + b.h * 0.38} r={b.w * 0.025} fill="url(#g-brass)" />)}
      {/* The keybed, the keys, and the case below with legs and pedals. */}
      <rect x={b.x - b.w * 0.02} y={k.y - b.h * 0.03} width={b.w * 1.04} height={k.h + b.h * 0.06} fill="#3A2216" stroke="#24140C" stroke-width="2" />
      <Keyboard k={k} clean={clean} />
      <rect x={b.x + b.w * 0.03} y={k.y + k.h + b.h * 0.03} width={b.w * 0.94} height={b.h * 0.3} fill={wood} stroke="#24140C" stroke-width="2.5" />
      <rect x={b.x + b.w * 0.12} y={k.y + k.h + b.h * 0.07} width={b.w * 0.76} height={b.h * 0.2} rx={3} fill="none" stroke="#24140C" stroke-width="1.5" opacity="0.6" />
      {[0.44, 0.56].map((f) => <rect key={f} x={b.x + b.w * f - 6} y={b.y + b.h * 0.95} width="12" height="5" rx="2" fill="url(#g-brass)" />)}
      {/* The top lid: shut flush, or lifted to show the compartment. */}
      {open ? (
        <g>
          <rect x={lid.x} y={lid.y} width={lid.w} height={lid.h} fill="#2B1A10" />
          <rect x={lid.x} y={lid.y + lid.h * 0.75} width={lid.w} height={lid.h * 0.25} fill="#3A2216" />
          <g class={fresh ? 'anim-slide' : undefined} style={fresh ? ({ '--from': `translateY(${b.h * 0.18}px)` } as Record<string, string>) : undefined}>
            <rect x={b.x - b.w * 0.01} y={b.y - b.h * 0.18} width={b.w * 1.02} height={b.h * 0.2} rx={3} fill="#5A3624" stroke="#24140C" stroke-width="2.5" />
          </g>
        </g>
      ) : (
        <rect x={b.x - b.w * 0.01} y={b.y} width={b.w * 1.02} height={b.h * 0.06} rx={3} fill="#5A3624" stroke="#24140C" stroke-width="2.5" />
      )}
    </g>
  );
}

const SPINES = ['#6B2E2A', '#2E4A3A', '#3A3E5A', '#7A5A2E', '#4A2E4A', '#2E3A2E', '#5A3A22', '#3A2E22', '#6A4A3A'];

/**
 * A shelf of numbered volumes on the wall. Each spine has a small label with
 * its number. Books that stick out stand forward of the rest: lower, a
 * little wider, with their side showing and a shadow beside them.
 */
export function BookRowArt({ b, books = [] }: { b: Box; books?: { n: number; out: boolean; color?: PropColor }[] }) {
  const n = Math.max(1, books.length);
  const bw = (b.w * 0.9) / n;
  const shelfY = b.y + b.h * 0.88;
  return (
    <g>
      {/* The shelf and its brackets. */}
      <rect x={b.x} y={shelfY} width={b.w} height={b.h * 0.12} fill="#6B4426" stroke="#3A2414" stroke-width="2" />
      {[0.12, 0.88].map((f) => <path key={f} d={`M${b.x + b.w * f} ${shelfY + b.h * 0.12} l0 ${b.h * 0.12} l${b.w * 0.04 * (f < 0.5 ? 1 : -1)} ${-b.h * 0.12}`} fill="#3A2414" />)}
      {books.map((book, i) => {
        const x = b.x + b.w * 0.05 + bw * i;
        const hgt = b.h * (0.62 + ((book.n * 7) % 5) * 0.04);
        // The ones that matter are bound in a color of their own; the rest are all brown leather.
        const c = book.color ? colorDef(book.color).hex : books.some((x) => x.color) ? (['#5A4230', '#4A382A', '#665040'][book.n % 3] as string) : (SPINES[(book.n * 4) % SPINES.length] as string);
        // Pulled forward: shifted down a little onto the shelf's front edge, with its side showing.
        const dy = book.out ? b.h * 0.1 : 0;
        const grow = book.out ? bw * 0.12 : 0;
        return (
          <g key={i}>
            {book.out && <rect x={x + bw - 1} y={shelfY - hgt + dy + 3} width={bw * 0.22} height={hgt - 3} fill="#000" opacity="0.28" />}
            {book.out && <path d={`M${x + bw + grow / 2} ${shelfY - hgt + dy} l${bw * 0.14} ${-b.h * 0.05} v${hgt} l${-bw * 0.14} ${b.h * 0.05} z`} fill="#E6DCC2" stroke="#8A7D5E" stroke-width="0.8" />}
            <rect x={x - grow / 2} y={shelfY - hgt + dy} width={bw - 1 + grow} height={hgt} rx={1.5} fill={c} stroke="#1E1410" stroke-width="1" />
            <rect x={x - grow / 2} y={shelfY - hgt + dy + hgt * 0.12} width={bw - 1 + grow} height={hgt * 0.04} fill="url(#g-brass)" opacity="0.8" />
            <rect x={x + bw * 0.15} y={shelfY - hgt + dy + hgt * 0.42} width={bw * 0.7 - 1} height={hgt * 0.22} rx={1} fill="#EDE3C8" />
            <text x={x + bw / 2 - 0.5} y={shelfY - hgt + dy + hgt * 0.59} text-anchor="middle" font-size={Math.min(bw * 0.62, hgt * 0.18)} font-family="Georgia, serif" font-weight="700" fill="#2B2118">
              {book.n}
            </text>
            {book.color && <Glyph color={book.color} x={x + bw / 2 - 0.5} y={shelfY - hgt + dy + hgt * 0.82} r={bw * 0.2} />}
          </g>
        );
      })}
    </g>
  );
}

/**
 * Red scribbles all over a sheet, thick as a child's crayon. Numbers are
 * written underneath in blue; through the red lens (`shown`) the red falls
 * away and only the blue numbers stand out.
 */
export function InkScribbles({ b, digits, shown }: { b: Box; digits: string; shown: boolean }) {
  // Scrawled back and forth at odd angles, like a child with a crayon: never a neat pattern.
  const jitter = (i: number, k: number) => (((i * 73 + k * 151 + digits.charCodeAt(k % digits.length) * 17) % 100) / 100 - 0.5);
  const lines = Array.from({ length: 24 }, (_, i) => {
    const y0 = b.y + b.h * (0.1 + 0.8 * ((i * 11) % 24) / 24);
    const tilt = jitter(i, 1) * b.h * 0.25;
    let d = `M${b.x + b.w * (0.06 + 0.1 * (jitter(i, 2) + 0.5))} ${y0}`;
    const steps = 5 + (i % 4);
    for (let k = 1; k <= steps; k++) {
      const x = b.x + b.w * (0.08 + (0.84 * k) / steps + 0.05 * jitter(i, k + 3));
      const y = y0 + (tilt * k) / steps + (k % 2 ? -1 : 1) * b.h * (0.04 + 0.05 * (jitter(i, k) + 0.5));
      d += ` L${x} ${y}`;
    }
    return d;
  });
  const fs = b.w * 0.2;
  return (
    <g aria-hidden="true">
      <text x={b.x + b.w / 2} y={b.y + b.h * 0.56} text-anchor="middle" font-size={fs} font-family="'Segoe Print', 'Bradley Hand', cursive" letter-spacing={fs * 0.08} fill="#3A6AB0" opacity={shown ? 1 : 0.55}>
        {digits}
      </text>
      <g opacity={shown ? 0.08 : 1} style={{ transition: 'opacity 900ms ease-out' }}>
        {lines.map((d, i) => (
          <path key={i} d={d} fill="none" stroke={i % 3 ? '#C2362B' : '#D9583C'} stroke-width={b.w * 0.022} stroke-linejoin="round" stroke-linecap="round" opacity="0.85" />
        ))}
      </g>
      {shown && <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#C2362B" opacity="0.18" />}
    </g>
  );
}

/** A magnifying glass with red glass in it. */
export function LensShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-30)`} aria-hidden="true">
      <rect x="14" y="-4" width="30" height="8" rx="3" fill="#5A3624" stroke="#24140C" stroke-width="1.5" />
      <circle cx="0" cy="0" r="17" fill="#D9483C" fill-opacity="0.75" stroke="url(#g-brass)" stroke-width="5" />
      <circle cx="0" cy="0" r="19.5" fill="none" stroke="#4A3410" stroke-width="1.2" />
      <path d="M-9 -7 q4 -5 10 -5" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
    </g>
  );
}

/** A small number pad on a brass plate, for drawing on furniture and doors. */
export function KeypadLock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <rect x="-17" y="-24" width="34" height="48" rx="4" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />
      <rect x="-12" y="-20" width="24" height="7" rx="1" fill="#2B3A2E" />
      {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-12 + (i % 3) * 8.5} y={-10 + Math.floor(i / 3) * 8} width="6" height="5.5" rx="1" fill="#F6F0DE" stroke="#4A3410" stroke-width="0.6" />)}
    </g>
  );
}

/**
 * A page of sheet music: five lines, and one note after another, each at its
 * own height. Nothing says which key is which: higher on the page is further
 * right on the keyboard.
 */
export function SheetMusic({ notes, x, y, w }: { notes: number[]; x: number; y: number; w: number }) {
  const h = w * 0.72;
  const line = h * 0.07;
  const top = y + h * 0.3;
  const bottom = top + line * 4;
  // Notes sit on lines and in spaces: each key one half-line apart, from below the staff upwards.
  const noteY = (n: number) => bottom + line - (n * line) / 2;
  const step = (w * 0.66) / Math.max(1, notes.length);
  return (
    <g aria-hidden="true">
      <rect x={x + w * 0.01} y={y + h * 0.02} width={w} height={h} fill="#000" opacity="0.12" />
      <rect x={x} y={y} width={w} height={h} fill="#F3ECD6" stroke="#B9A57A" stroke-width={w * 0.006} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={x + w * 0.06} y1={top + i * line} x2={x + w * 0.94} y2={top + i * line} stroke="#3A2E1E" stroke-width={w * 0.004} />)}
      <line x1={x + w * 0.94} y1={top} x2={x + w * 0.94} y2={bottom} stroke="#3A2E1E" stroke-width={w * 0.008} />
      {/* A treble clef: its spiral wraps the G line, so the bottom line is E and the ledger line below is middle C. */}
      <path
        d={(() => {
          // In staff units: y 0 is the top line, 4 the bottom; x in line spacings from the clef's left.
          const X = (v: number) => (x + w * 0.09 + v * line).toFixed(2);
          const Y = (v: number) => (top + v * line).toFixed(2);
          const P = (a: number, b: number) => `${X(a)} ${Y(b)}`;
          return `M${P(1.15, 3.05)} C${P(1.6, 2.8)} ${P(1.65, 3.6)} ${P(1.1, 3.65)} C${P(0.45, 3.7)} ${P(0.3, 2.9)} ${P(0.6, 2.45)} C${P(0.95, 1.9)} ${P(1.65, 1.5)} ${P(1.7, 0.4)} C${P(1.75, -0.5)} ${P(1.35, -1.4)} ${P(1.12, -1.4)} C${P(0.8, -1.4)} ${P(0.72, -0.3)} ${P(0.95, 0.6)} L${P(1.38, 5.0)} C${P(1.48, 5.65)} ${P(0.75, 5.85)} ${P(0.62, 5.3)}`;
        })()}
        fill="none"
        stroke="#3A2E1E"
        stroke-width={w * 0.008}
        stroke-linecap="round"
      />
      <circle cx={x + w * 0.09 + 0.72 * line} cy={top + 5.3 * line} r={line * 0.28} fill="#3A2E1E" />
      {notes.map((n, i) => {
        const nx = x + w * 0.24 + step * (i + 0.5);
        const ny = noteY(n);
        const ledger = ny > bottom + line * 0.9 ? [bottom + line] : ny < top - line * 0.9 ? [top - line] : [];
        return (
          <g key={i}>
            {ledger.map((ly) => <line key={ly} x1={nx - line * 1.1} y1={ly} x2={nx + line * 1.1} y2={ly} stroke="#3A2E1E" stroke-width={w * 0.004} />)}
            <ellipse cx={nx} cy={ny} rx={line * 0.68} ry={line * 0.48} transform={`rotate(-20 ${nx} ${ny})`} fill="#2B2118" />
            <line x1={nx + line * 0.62} y1={ny} x2={nx + line * 0.62} y2={ny - line * 3.2} stroke="#2B2118" stroke-width={w * 0.005} />
          </g>
        );
      })}
    </g>
  );
}
