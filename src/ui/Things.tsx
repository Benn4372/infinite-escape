// Things she can pick up, drawn in the same painted style as the locks.
// A key's bow is shaped like the emblem on the lock it opens: nothing is labelled.

import { CanShape, WinderShape } from './Curios';
import { CordShape, MagnetShape, OilShape, ShadeShape } from './Fittings';
import { AlmanacPage, madeThing, WarmedPage } from './Makings';
import { BroomShape, KettleShape, MatchesShape, TapHandleShape } from './Household';
import { colorDef } from '../core/markers';
import type { Clue, ItemDef, SlideMark } from '../core/types';
import { EmblemShape, GearShape, HandleArt, MotifIcon, Pips } from './Locks';
import { LensShape } from './Parlour';
import { FuseShape } from './Systems';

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
  if (item.kind === 'gear') {
    const r = item.name.includes('large') ? 34 : item.name.includes('small') ? 20 : 27;
    return (
      <g transform={t} aria-hidden="true">
        <GearShape x={0} y={0} r={r} teeth={item.name.includes('large') ? 12 : item.name.includes('small') ? 7 : 9} />
      </g>
    );
  }
  const own = madeThing(item, x, y, s);
  if (own) return own;
  if (item.kind === 'kettle' || item.kind === 'kettle-full') return <KettleShape x={x - 4 * s} y={y + 2 * s} s={1.1 * s} full={item.kind === 'kettle-full'} />;
  if (item.kind === 'magnet' || item.kind === 'line') return <MagnetShape x={x + (item.kind === 'line' ? 12 * s : 0)} y={y} s={1.1 * s} cord={item.kind === 'line'} />;
  if (item.kind === 'cord') return <CordShape x={x} y={y} s={1.1 * s} />;
  if (item.kind === 'shade') return <ShadeShape x={x} y={y} s={1.1 * s} />;
  if (item.kind === 'oil') return <OilShape x={x} y={y} s={1.15 * s} />;
  if (item.kind === 'matches') return <MatchesShape x={x} y={y} s={1.2 * s} />;
  if (item.kind === 'broom') return <BroomShape x={x} y={y} s={1.1 * s} />;
  if (item.kind === 'tap-handle') return <TapHandleShape x={x} y={y} s={1.3 * s} />;
  if (item.kind === 'winder') return <WinderShape x={x} y={y} s={1.2 * s} />;
  if (item.kind === 'can') return <CanShape x={x - 4 * s} y={y} s={1.1 * s} />;
  if (item.kind === 'lens') return <LensShape x={x} y={y} s={1.1 * s} />;
  if (item.kind === 'fuse') return <FuseShape x={x} y={y} s={1.2 * s} angle={-12} />;
  if (item.kind === 'ladder') {
    // A folding ladder, folded flat: two rails and their rungs.
    return (
      <g transform={t} aria-hidden="true">
        {[-9, 9].map((dy) => (
          <line key={dy} x1="-46" y1={dy} x2="46" y2={dy} stroke="#6B4426" stroke-width="6" stroke-linecap="round" />
        ))}
        {[-36, -18, 0, 18, 36].map((dx) => (
          <line key={dx} x1={dx} y1="-9" x2={dx} y2="9" stroke="#8A6238" stroke-width="5" />
        ))}
        <circle cx="0" cy="-9" r="3" fill="url(#g-steel)" />
        <circle cx="0" cy="9" r="3" fill="url(#g-steel)" />
      </g>
    );
  }
  // Keys differ by look: long or short, brass or iron. The look never says which lock.
  const long = item.name.includes('long') ? 10 : item.name.includes('small') ? -8 : 0;
  const metal = /iron|pewter/.test(item.name) ? 'url(#g-steel)' : 'url(#g-brass)';
  const edge = item.name.includes('iron') ? '#2B3133' : rim;
  return (
    <g transform={t} aria-hidden="true">
      <path d={`M-12 0 H${26 + long}`} stroke={edge} stroke-width="8" stroke-linecap="round" />
      <path d={`M-12 0 H${26 + long}`} stroke={metal} stroke-width="5" stroke-linecap="round" />
      <path d={`M${14 + long} 2 v9 h5 v-9 M${22 + long} 2 v6`} stroke={edge} stroke-width="3" fill={metal} />
      {item.emblem ? (
        <EmblemShape emblem={item.emblem} x={-26} y={0} r={15} fill={metal} stroke={edge} />
      ) : (
        <>
          <circle cx="-26" cy="0" r="12" fill={metal} stroke={edge} stroke-width="2" />
          <circle cx="-26" cy="0" r="4.5" fill="#F6F0DE" stroke={edge} stroke-width="1.5" />
        </>
      )}
    </g>
  );
}

/**
 * A glass slide, w by h, centred on (x, y). `layers` says what is etched on
 * it: pictures, colored rings, or both when two slides are laid together.
 * Each ring also carries its color's shape, so color is never the only cue.
 */
export function SlideArt({ marks, layers, x, y, w, h, top = false }: { marks: SlideMark[]; layers: ('pictures' | 'rings')[]; x: number; y: number; w: number; h: number; top?: boolean }) {
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const r = h * 0.17;
  return (
    <g aria-hidden="true">
      {/* A slide laid on top of another is clear glass: what is under it shows through. */}
      {!top && <rect x={x0 + w * 0.02} y={y0 + h * 0.04} width={w} height={h} rx={h * 0.06} fill="#000" opacity="0.15" />}
      <rect x={x0} y={y0} width={w} height={h} rx={h * 0.06} fill="#DDEEF0" fill-opacity={top ? 0.15 : 0.75} stroke="#7FA3A8" stroke-width={h * 0.025} />
      <path d={`M${x0 + w * 0.06} ${y0 + h * 0.12} l${w * 0.18} 0 M${x0 + w * 0.06} ${y0 + h * 0.12} l0 ${h * 0.2}`} stroke="#FFFFFF" stroke-width={h * 0.025} stroke-linecap="round" opacity="0.9" />
      {marks.map((m, i) => {
        const cx = x0 + w * m.x;
        const cy = y0 + h * m.y;
        const ring = layers.includes('rings') && m.ring ? colorDef(m.ring) : null;
        return (
          <g key={i}>
            {ring && <circle cx={cx} cy={cy} r={r * 1.25} fill="none" stroke={ring.hex} stroke-width={r * 0.22} />}
            {ring && (
              <text x={cx + r * 1.15} y={cy - r * 0.95} font-size={r * 0.7} text-anchor="middle" fill={ring.hex}>
                {ring.glyph}
              </text>
            )}
            {layers.includes('pictures') && m.motif && <MotifIcon motif={m.motif} x={cx} y={cy} r={r * 0.8} color="#2B3A3C" />}
          </g>
        );
      })}
    </g>
  );
}

/** A torn strip of an old photograph: sepia, with ragged edges where it was torn. */
export function PhotoScrap({ piece, of }: { piece: number; of: number }) {
  const w = 60 / of + 14;
  const left = piece === 0 ? 'L-26 -22' : 'L-22 -14 L-27 -4 L-21 6 L-26 16';
  const right = piece === of - 1 ? `L${w - 26} 22` : `L${w - 22} 14 L${w - 28} 4 L${w - 21} -6 L${w - 27} -16`;
  return (
    <g aria-hidden="true">
      <path d={`M-26 -22 H${w - 26} ${right} L${w - 26} 22 H-26 ${left} Z`} fill="#C8B48A" stroke="#7A6646" stroke-width="2" />
      <path d={`M-20 -14 H${w - 32} V14 H-20 Z`} fill="#8A7454" opacity="0.6" />
      <path d={`M-20 8 L${-20 + (w - 12) * 0.3} -4 L${-20 + (w - 12) * 0.6} 4 L${w - 32} -6 V14 H-20 Z`} fill="#5E4C34" opacity="0.6" />
    </g>
  );
}

/** A picture card or scrap of paper, lying where it was found. */
export function NoteArt({ clue, x, y, s = 1 }: { clue: Clue; x: number; y: number; s?: number }) {
  if (clue.kind === 'photo') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-6)`} aria-hidden="true">
        <PhotoScrap piece={clue.piece} of={clue.of} />
      </g>
    );
  }
  if (clue.kind === 'tile') {
    // A small tile, like half a domino: its color as a border, its shape in a corner, dots in the middle.
    const c = colorDef(clue.color);
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-5)`} aria-hidden="true">
        <rect x="-24" y="-24" width="48" height="48" rx="7" fill="#F6F0DE" stroke={c.hex} stroke-width="6" />
        <text x="15" y="-11" text-anchor="middle" font-size="11" fill={c.hex}>
          {c.glyph}
        </text>
        <Pips x={0} y={2} r={17} n={clue.pips} />
      </g>
    );
  }
  if (clue.kind === 'map') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`} aria-hidden="true">
        <rect x="-34" y="-24" width="68" height="48" fill="#EFE6CC" stroke="#9C8A62" stroke-width="2" />
        <line x1="0" y1="-24" x2="0" y2="24" stroke="#9C8A62" stroke-width="1.5" />
        <line x1="-34" y1="0" x2="34" y2="0" stroke="#9C8A62" stroke-width="1" opacity="0.6" />
        {[[-26, -16], [-8, -16], [-26, 4], [8, 4]].map(([rx = 0, ry = 0], i) => (
          <rect key={i} x={rx} y={ry} width="16" height="12" fill="none" stroke="#3A5A7A" stroke-width="1.6" />
        ))}
      </g>
    );
  }
  if (clue.kind === 'almanac') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-3)`} aria-hidden="true">
        <AlmanacPage hour={clue.hour} minute={clue.minute} x={-34} y={-24} w={68} />
      </g>
    );
  }
  if (clue.kind === 'steam') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(2)`} aria-hidden="true">
        <WarmedPage d={clue} x={-34} y={-22} w={68} />
      </g>
    );
  }
  if (clue.kind === 'sheet') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-3)`} aria-hidden="true">
        <rect x="-32" y="-24" width="64" height="48" fill="#F3ECD6" stroke="#B9A57A" stroke-width="2" />
        {[-10, -5, 0, 5, 10].map((ly) => <line key={ly} x1="-26" x2="26" y1={ly} y2={ly} stroke="#3A2E1E" stroke-width="1" />)}
        {[[-14, 5], [-2, -5], [10, 2]].map(([nx = 0, ny = 0]) => <ellipse key={nx} cx={nx} cy={ny} rx="3.6" ry="2.6" fill="#2B2118" />)}
      </g>
    );
  }
  if (clue.kind === 'pipes') {
    // A folded sheet with a wiggly line of pipe and a few little circles on it.
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(3)`} aria-hidden="true">
        <rect x="-32" y="-24" width="64" height="48" fill="#EFE6CC" stroke="#9C8A62" stroke-width="2" />
        <path d="M-24 -20 V-8 C-10 -16 4 10 12 2 S22 14 24 20" fill="none" stroke="#2B3A4C" stroke-width="2.5" />
        {[[-12, -8], [6, 4], [18, 12]].map(([cx = 0, cy = 0]) => <circle key={cx} cx={cx} cy={cy} r="4.5" fill="#EFE6CC" stroke="#2B3A4C" stroke-width="2" />)}
      </g>
    );
  }
  if (clue.kind === 'slide') {
    return (
      <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`} aria-hidden="true">
        <SlideArt marks={clue.marks} layers={[clue.layer]} x={0} y={0} w={78} h={50} />
      </g>
    );
  }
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
