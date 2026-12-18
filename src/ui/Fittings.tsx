// More of the house at work: a curtained window, an oil lamp whose pierced
// shade throws a drawing on the wall, a drain, and a winch with the chandelier
// it lets down. With them: a magnet, a curtain cord, the two tied together, a
// lampshade and an oil can. Drawn in code, in the same painted style.

import { colorDef } from '../core/markers';
import type { Dir, ItemDef, Motif, PropColor } from '../core/types';
import { Glyph } from './Curios';
import { BucketShape } from './Makings';
import type { Drawing } from './Household';
import { MotifIcon } from './Locks';
import type { Box } from './Systems';

/** Where the lamp throws its light: on the wall over it. */
export function lightOf(b: Box): Box {
  return { x: b.x + b.w / 2 - 150, y: b.y - 225, w: 300, h: 190 };
}

/** Where things hang once the chandelier is down. */
export function crystalsOf(b: Box): Box {
  return { x: b.x + b.w * 0.2, y: b.y + b.h * 0.86, w: b.w * 0.6, h: b.h * 0.1 };
}

/** A tall window. The curtains stand open on daylight until they are drawn; the cord may come away. */
export function WindowArt({ b, drawn, cord, night }: { b: Box; drawn: boolean; cord: boolean; night?: boolean }) {
  const fold = (x: number, w: number) => (
    <g>
      <rect x={x} y={b.y - 4} width={w} height={b.h + 22} fill="#7A2E35" stroke="#3E1418" stroke-width="2" />
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1={x + w * f} y1={b.y} x2={x + w * f} y2={b.y + b.h + 16} stroke="#4E1A20" stroke-width="3" opacity="0.6" />)}
    </g>
  );
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={night ? '#131C3C' : '#BFE0EA'} stroke="#5A4430" stroke-width="7" />
      <path d={`M${b.x + 4} ${b.y + b.h * 0.72} q${b.w * 0.25} -${b.h * 0.14} ${b.w * 0.5} 0 t${b.w * 0.46} 0 V${b.y + b.h - 4} H${b.x + 4} Z`} fill={night ? '#1A2634' : '#8FB08A'} />
      {night && [[0.2, 0.2], [0.36, 0.42], [0.66, 0.16], [0.8, 0.36], [0.6, 0.5]].map(([fx = 0, fy = 0]) => <circle key={fx} cx={b.x + b.w * fx} cy={b.y + b.h * fy} r="2" fill="#F3EFD0" />)}
      <line x1={b.x + b.w / 2} y1={b.y} x2={b.x + b.w / 2} y2={b.y + b.h} stroke="#5A4430" stroke-width="5" />
      <line x1={b.x} y1={b.y + b.h / 2} x2={b.x + b.w} y2={b.y + b.h / 2} stroke="#5A4430" stroke-width="5" />
      {drawn ? (
        <g class="steam-in">
          {fold(b.x - 14, b.w / 2 + 16)}
          {fold(b.x + b.w / 2 - 2, b.w / 2 + 16)}
        </g>
      ) : (
        <g>
          {fold(b.x - 18, b.w * 0.2)}
          {fold(b.x + b.w * 0.8 + 18, b.w * 0.2)}
        </g>
      )}
      <rect x={b.x - 26} y={b.y - 14} width={b.w + 52} height="9" rx="4" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1.5" />
      {cord && (
        <g>
          <path d={`M${b.x + b.w + 12} ${b.y - 8} q7 ${b.h * 0.35} 0 ${b.h * 0.68}`} fill="none" stroke="#D9B45A" stroke-width="4" />
          <path d={`M${b.x + b.w + 7} ${b.y + b.h * 0.66} h10 l3 18 h-16 Z`} fill="#D9B45A" stroke="#7A5C1C" stroke-width="1.5" />
        </g>
      )}
    </g>
  );
}

/** A drawing made of points of light: every line a row of small holes. */
export function LightDrawing({ d, r: box }: { d: Drawing; r: Box }) {
  const n = d.motifs?.length ?? d.dirs?.length ?? d.digits?.length ?? 1;
  const step = box.w / n;
  const r = Math.min(step * 0.36, box.h * 0.3);
  const angle: Record<Dir, number> = { U: -90, R: 0, D: 90, L: 180 };
  return (
    <g aria-hidden="true">
      {Array.from({ length: n }, (_, i) => {
        const cx = box.x + step * (i + 0.5);
        const cy = box.y + box.h / 2;
        if (d.motifs) return <MotifIcon key={i} motif={d.motifs[i] as Motif} x={cx} y={cy} r={r} color="#FFFBE0" />;
        if (d.dirs)
          return (
            <path key={i} transform={`rotate(${angle[d.dirs[i] as Dir]} ${cx} ${cy})`} d={`M${cx - r} ${cy} H${cx + r} M${cx + r * 0.3} ${cy - r * 0.6} L${cx + r} ${cy} L${cx + r * 0.3} ${cy + r * 0.6}`} fill="none" stroke="#FFFBE0" stroke-width={r * 0.24} stroke-linecap="round" stroke-dasharray={`0.1 ${r * 0.33}`} />
          );
        return (
          <text key={i} x={cx} y={cy + r * 0.75} text-anchor="middle" font-size={r * 2.1} font-family="Georgia, serif" font-weight="700" fill="#FFFBE0">
            {d.digits?.[i]}
          </text>
        );
      })}
    </g>
  );
}

/** A standing oil lamp: bare until it has its shade, dark until it is filled and lit. */
export function LampArt({ b, lit, shade, gloom, drawing }: { b: Box; lit: boolean; shade: boolean; gloom: boolean; drawing?: Drawing }) {
  const cx = b.x + b.w / 2;
  const head = b.y + b.h * 0.22;
  const light = lightOf(b);
  return (
    <g>
      <ellipse cx={cx} cy={b.y + b.h + 3} rx={b.w * 0.42} ry="7" fill="#000" opacity="0.2" />
      {lit && gloom && shade && drawing && (
        <g class="steam-in">
          <ellipse cx={cx} cy={light.y + light.h / 2} rx={light.w / 2} ry={light.h / 2} fill="#2A2016" opacity="0.82" />
          <LightDrawing d={drawing} r={{ x: light.x + light.w * 0.1, y: light.y + light.h * 0.2, w: light.w * 0.8, h: light.h * 0.6 }} />
        </g>
      )}
      <rect x={cx - 4} y={head + 14} width="8" height={b.h * 0.7} fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="1.5" />
      <path d={`M${cx - b.w * 0.36} ${b.y + b.h} Q${cx} ${b.y + b.h * 0.86} ${cx + b.w * 0.36} ${b.y + b.h} Z`} fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
      {/* The oil glass, and the chimney over the wick. */}
      <ellipse cx={cx} cy={head + 16} rx={b.w * 0.24} ry={b.h * 0.055} fill="#6E8A7A" fill-opacity="0.75" stroke="#3E5248" stroke-width="2" />
      <path d={`M${cx - 10} ${head + 4} C${cx - 18} ${head - 16} ${cx - 8} ${head - 30} ${cx - 7} ${head - 46} H${cx + 7} C${cx + 8} ${head - 30} ${cx + 18} ${head - 16} ${cx + 10} ${head + 4} Z`} fill={lit ? '#FFE9A8' : '#DCE6E8'} fill-opacity="0.55" stroke="#8A989A" stroke-width="1.5" />
      {lit ? <path class="fire-flicker" d={`M${cx} ${head - 24} q8 12 0 22 q-8 -10 0 -22`} fill="#FFB23E" /> : <rect x={cx - 1.5} y={head - 8} width="3" height="9" fill="#EDE6D2" />}
      {shade && (
        <g>
          <path d={`M${cx - b.w * 0.22} ${head - 50} H${cx + b.w * 0.22} L${cx + b.w * 0.42} ${head + 2} H${cx - b.w * 0.42} Z`} fill={lit ? '#D99A4A' : '#A6763C'} stroke="#5A3A18" stroke-width="2" />
          {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={cx - b.w * 0.26 + (i % 5) * b.w * 0.13} cy={head - 38 + Math.floor(i / 5) * 14} r="1.8" fill={lit ? '#FFF6CC' : '#4A2E12'} />)}
        </g>
      )}
    </g>
  );
}

/** An iron drain in the floor, with something catching the light far down. */
export function DrainArt({ b, full }: { b: Box; full: boolean }) {
  return (
    <g>
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w / 2} ry={b.h / 2} fill="#57524A" stroke="#2A2624" stroke-width="3" />
      <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2} rx={b.w * 0.42} ry={b.h * 0.39} fill="#0C0A09" />
      {full && <circle class="glint" cx={b.x + b.w * 0.55} cy={b.y + b.h * 0.58} r="4" fill="#FFF4C8" />}
      {[-0.3, -0.15, 0, 0.15, 0.3].map((f) => <line key={f} x1={b.x + b.w * (0.5 + f)} y1={b.y + b.h * (0.14 + Math.abs(f) * 0.4)} x2={b.x + b.w * (0.5 + f)} y2={b.y + b.h * (0.86 - Math.abs(f) * 0.4)} stroke="#6E675C" stroke-width="5" />)}
    </g>
  );
}

/** A winch bolted to the floor, its chain running down through a hole in the boards. Rusted until it is oiled. */
export function WinchArt({ b, oiled, down }: { b: Box; oiled: boolean; down: boolean }) {
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.45;
  const metal = oiled ? '#6A6F70' : '#8A5A3A';
  const spin = down ? 130 : 0;
  return (
    <g>
      <ellipse cx={cx} cy={b.y + b.h + 2} rx={b.w * 0.5} ry="6" fill="#000" opacity="0.2" />
      {[0.14, 0.74].map((f) => <path key={f} d={`M${b.x + b.w * f} ${b.y + b.h} L${b.x + b.w * (f + 0.03)} ${b.y + b.h * 0.2} h${b.w * 0.08} L${b.x + b.w * (f + 0.14)} ${b.y + b.h} Z`} fill="#4A3A2C" stroke="#24180E" stroke-width="2" />)}
      <rect x={b.x + b.w * 0.22} y={cy - b.h * 0.17} width={b.w * 0.56} height={b.h * 0.34} rx="5" fill={metal} stroke="#2E2018" stroke-width="2.5" />
      {Array.from({ length: down ? 2 : 6 }, (_, i) => <line key={i} x1={b.x + b.w * (0.3 + i * 0.08)} y1={cy - b.h * 0.17} x2={b.x + b.w * (0.3 + i * 0.08)} y2={cy + b.h * 0.17} stroke="#2E2A26" stroke-width="5" stroke-dasharray="7 3" />)}
      <line x1={cx} y1={cy + b.h * 0.17} x2={cx} y2={b.y + b.h} stroke="#2E2A26" stroke-width="5" stroke-dasharray="7 3" />
      <ellipse cx={cx} cy={b.y + b.h - 2} rx="12" ry="4" fill="#120C08" />
      {/* The crank. */}
      <g transform={`rotate(${spin} ${b.x + b.w * 0.86} ${cy})`}>
        <path d={`M${b.x + b.w * 0.78} ${cy} h${b.w * 0.1} v${-b.h * 0.3} h${b.w * 0.1}`} fill="none" stroke={metal} stroke-width="8" stroke-linejoin="round" />
        <rect x={b.x + b.w * 0.92} y={cy - b.h * 0.36} width={b.w * 0.13} height={b.h * 0.11} rx="4" fill="#8A6238" stroke="#3E2A14" stroke-width="1.5" />
      </g>
      {!oiled && [0.3, 0.46, 0.62].map((f, i) => <circle key={f} cx={b.x + b.w * f} cy={cy + (i - 1) * 8} r="5" fill="#B5673A" opacity="0.8" />)}
    </g>
  );
}

/** A chandelier on a chain: high against the ceiling, or let down to where she can reach. */
export function ChandelierArt({ b, down, full }: { b: Box; down: boolean; full: boolean }) {
  const cx = b.x + b.w / 2;
  const y = down ? b.y + b.h * 0.72 : b.y + b.h * 0.12;
  return (
    <g>
      <line x1={cx} y1={b.y - 10} x2={cx} y2={y} stroke="#4A3A20" stroke-width="5" stroke-dasharray="9 4" />
      <circle cx={cx} cy={b.y - 4} r="13" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
      <path d={`M${cx} ${y} L${b.x + b.w * 0.1} ${y + 46} H${b.x + b.w * 0.9} Z`} fill="none" stroke="url(#g-brass)" stroke-width="5" />
      <ellipse cx={cx} cy={y + 48} rx={b.w * 0.42} ry="11" fill="none" stroke="url(#g-brass)" stroke-width="7" />
      {[0.1, 0.3, 0.5, 0.7, 0.9].map((f) => (
        <g key={f}>
          <rect x={b.x + b.w * f - 5} y={y + 18} width="10" height="26" fill="#F3ECD6" stroke="#B9A57A" stroke-width="1" />
          <path d={`M${b.x + b.w * f} ${y + 60} l6 10 l-6 14 l-6 -14 Z`} fill="#CFE4EA" stroke="#7FA3A8" stroke-width="1.2" />
        </g>
      ))}
      {full && !down && <circle class="glint" cx={cx + 12} cy={y + 64} r="6" fill="#FFF4C8" />}
    </g>
  );
}

/** A horseshoe magnet, red with bare tips; or hung on the end of its cord. */
export function MagnetShape({ x, y, s = 1, cord = false }: { x: number; y: number; s?: number; cord?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      {cord && <path d="M0 -14 C-4 -30 -34 -30 -36 -10 S-18 16 -30 24" fill="none" stroke="#D9B45A" stroke-width="3.5" />}
      <path d="M-14 18 V0 A14 14 0 0 1 14 0 V18" fill="none" stroke="#5A1410" stroke-width="13" />
      <path d="M-14 18 V0 A14 14 0 0 1 14 0 V18" fill="none" stroke="#B3261E" stroke-width="9.5" />
      {[-14, 14].map((mx) => <rect key={mx} x={mx - 5} y="10" width="10" height="10" fill="#C9D0D2" stroke="#4A5254" stroke-width="1" />)}
    </g>
  );
}

/** A long gold cord, looped, with a tassel. */
export function CordShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      {[0, 7, 14].map((d) => <ellipse key={d} cx={-4} cy={d - 7} rx={24 - d * 0.4} ry="11" fill="none" stroke="#7A5C1C" stroke-width="5" />)}
      {[0, 7, 14].map((d) => <ellipse key={d} cx={-4} cy={d - 7} rx={24 - d * 0.4} ry="11" fill="none" stroke="#D9B45A" stroke-width="3" />)}
      <path d="M18 4 q12 2 10 12 M23 14 h10 l3 12 h-16 Z" fill="#D9B45A" stroke="#7A5C1C" stroke-width="1.5" />
    </g>
  );
}

/** A lampshade pricked with rows of little holes. */
export function ShadeShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M-16 -20 H16 L32 20 H-32 Z" fill="#A6763C" stroke="#5A3A18" stroke-width="2" />
      <ellipse cx="0" cy="-20" rx="16" ry="4" fill="#5A3A18" />
      {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={-18 + (i % 6) * 7.2} cy={-8 + Math.floor(i / 6) * 9 + (i % 2) * 2} r="1.7" fill="#FFF6CC" />)}
    </g>
  );
}

/** A tin oil can with a long thin spout. */
export function OilShape({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true">
      <path d="M2 -4 L30 -24" stroke="#2E3A34" stroke-width="5" stroke-linecap="round" />
      <path d="M2 -4 L30 -24" stroke="#7C9484" stroke-width="2.5" stroke-linecap="round" />
      <path d="M-22 20 L-16 -2 H10 L16 20 Z" fill="#4E6A58" stroke="#22302A" stroke-width="2" />
      <ellipse cx="-3" cy="20" rx="19" ry="4" fill="#3C5446" stroke="#22302A" stroke-width="1.5" />
      <path d="M-15 2 C-32 0 -32 18 -20 16" fill="none" stroke="#22302A" stroke-width="3.5" />
      <path d="M32 -20 q4 7 0 9 q-4 -2 0 -9" fill="#C98A2A" />
    </g>
  );
}

/** A string of four flags on two nails. Each color has its own mark too. */
export function BuntingArt({ b, colors }: { b: Box; colors: PropColor[] }) {
  const sag = (f: number) => b.y + b.h * (0.12 + 0.9 * f * (1 - f));
  const w = (b.w * 0.94) / Math.max(1, colors.length);
  return (
    <g>
      <path d={`M${b.x} ${sag(0)} Q${b.x + b.w / 2} ${b.y + b.h * 0.57} ${b.x + b.w} ${sag(1)}`} fill="none" stroke="#4A3A28" stroke-width="3" />
      {[0, 1].map((f) => <circle key={f} cx={b.x + b.w * f} cy={sag(f)} r="5" fill="url(#g-brass)" stroke="#4A3410" stroke-width="1.5" />)}
      {colors.map((c, i) => {
        const x = b.x + b.w * 0.03 + w * i;
        const [y0, y1] = [sag((x + w * 0.08 - b.x) / b.w), sag((x + w * 0.92 - b.x) / b.w)];
        return (
          <g key={c}>
            <path d={`M${x + w * 0.08} ${y0} L${x + w * 0.92} ${y1} L${x + w / 2} ${(y0 + y1) / 2 + b.h * 0.58} Z`} fill={colorDef(c).hex} stroke="#2B2118" stroke-width="2" stroke-linejoin="round" />
            <Glyph color={c} x={x + w / 2} y={(y0 + y1) / 2 + b.h * 0.2} r={w * 0.14} />
          </g>
        );
      })}
    </g>
  );
}

/** A small plain flag stamped into a lock: it goes by the order of the flags. */
export function FlagStamp({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} aria-hidden="true" fill="none" stroke="#3A2810" stroke-width="2" stroke-linejoin="round" opacity="0.85">
      <path d="M-17 -5 Q0 2 17 -5" />
      <path d="M-13 -3.5 L-3 -1.5 L-8.5 9 Z M3 -1.5 L13 -3.5 L8.5 9 Z" fill="#3A2810" fill-opacity="0.35" />
    </g>
  );
}

/** A broom stood on its bristles, or a crowbar on its end, its top resting on the wall, with its shadow there. */
export function LeaningArt({ b, what }: { b: Box; what?: ItemDef['kind'] }) {
  const foot = { x: b.x + b.w * 0.3, y: b.y + b.h };
  if (what === 'bucket')
    return (
      <g>
        <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 2} rx="34" ry="6" fill="#000" opacity="0.25" />
        <BucketShape x={b.x + b.w / 2} y={b.y + b.h - 38} s={1.35} hole />
      </g>
    );
  if (what === 'crowbar') {
    const top = { x: b.x + b.w * 0.62, y: b.y + b.h * 0.42 };
    return (
      <g>
        <ellipse cx={foot.x} cy={foot.y + 1} rx="16" ry="4" fill="#000" opacity="0.25" />
        <line x1={foot.x + 10} y1={foot.y - 4} x2={top.x + 12} y2={top.y + 4} stroke="#000" stroke-width="9" opacity="0.13" stroke-linecap="round" />
        {([['#3E4648', 11], ['url(#g-steel)', 7]] as const).map(([c, w]) => <path key={c} d={`M${foot.x} ${foot.y - 4} L${top.x} ${top.y} q5 -16 -10 -19 l-9 4`} fill="none" stroke={c} stroke-width={w} stroke-linecap="round" stroke-linejoin="round" />)}
      </g>
    );
  }
  const top = { x: b.x + b.w * 0.74, y: b.y + 4 };
  const k = 0.2;
  const neck = { x: foot.x + (top.x - foot.x) * k, y: foot.y + (top.y - foot.y) * k };
  return (
    <g>
      <ellipse cx={foot.x} cy={foot.y + 2} rx="30" ry="5" fill="#000" opacity="0.25" />
      <line x1={neck.x + 13} y1={neck.y} x2={top.x + 13} y2={top.y + 6} stroke="#000" stroke-width="8" opacity="0.13" stroke-linecap="round" />
      <line x1={neck.x} y1={neck.y} x2={top.x} y2={top.y} stroke="#5A3A1C" stroke-width="9" stroke-linecap="round" />
      <line x1={neck.x - 1} y1={neck.y} x2={top.x - 1} y2={top.y} stroke="#A87A48" stroke-width="5" stroke-linecap="round" />
      <path d={`M${neck.x - 9} ${neck.y - 2} L${neck.x + 9} ${neck.y + 2} L${foot.x + 27} ${foot.y} L${foot.x - 29} ${foot.y} Z`} fill="#C9A45A" stroke="#6E5424" stroke-width="2" stroke-linejoin="round" />
      {[-18, -9, 0, 9, 17].map((d) => <line key={d} x1={neck.x + d * 0.35} y1={neck.y + 8} x2={foot.x + d * 1.15} y2={foot.y - 2} stroke="#8A6C30" stroke-width="1.6" />)}
      <line x1={neck.x - 13} y1={neck.y + 14} x2={neck.x + 10} y2={neck.y + 19} stroke="#8E2F22" stroke-width="4" />
    </g>
  );
}

/** A folding ladder lying flat along the floor: the far rail, the rungs, the near rail. */
export function LyingLadder({ b }: { b: Box }) {
  const far = b.y + b.h * 0.3;
  const near = b.y + b.h * 0.86;
  const lean = 22;
  const n = 9;
  return (
    <g>
      <path d={`M${b.x + lean} ${far + 8} L${b.x + b.w} ${far + 8} L${b.x + b.w - lean} ${near + 9} L${b.x} ${near + 9} Z`} fill="#000" opacity="0.28" />
      <line x1={b.x + lean} y1={far} x2={b.x + b.w} y2={far} stroke="#8A6238" stroke-width="9" stroke-linecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const f = (i + 0.5) / n;
        return <line key={i} x1={b.x + lean + (b.w - lean) * f} y1={far} x2={b.x + (b.w - lean) * f} y2={near} stroke="#B98A52" stroke-width="7" />;
      })}
      <line x1={b.x} y1={near} x2={b.x + b.w - lean} y2={near} stroke="#7A5430" stroke-width="13" stroke-linecap="round" />
      <line x1={b.x + 2} y1={near - 3} x2={b.x + b.w - lean - 2} y2={near - 3} stroke="#D0A468" stroke-width="6" stroke-linecap="round" />
    </g>
  );
}
