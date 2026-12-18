// Locks and small hardware drawn in the same painted style as the Glitch
// furniture: soft gradients, a darker rim, a highlight. Shared gradients live
// in <PaintDefs/>, rendered once per page.

import type { Emblem, Motif, PropColor } from '../core/types';
import { colorDef, MOTIFS } from '../core/markers';

export function PaintDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <linearGradient id="g-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#F4DB8E" />
          <stop offset="0.45" stop-color="#C9A04A" />
          <stop offset="1" stop-color="#7E5A1E" />
        </linearGradient>
        <linearGradient id="g-brass-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#A47D33" />
          <stop offset="1" stop-color="#5E4214" />
        </linearGradient>
        <linearGradient id="g-steel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#F1F3F2" />
          <stop offset="0.5" stop-color="#A9B1B3" />
          <stop offset="1" stop-color="#5E676A" />
        </linearGradient>
        <radialGradient id="g-button" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stop-color="#FFFFFF" />
          <stop offset="0.5" stop-color="#C9CED0" />
          <stop offset="1" stop-color="#6E777A" />
        </radialGradient>
        <linearGradient id="g-in-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#000" stop-opacity="0.6" />
          <stop offset="0.3" stop-color="#000" stop-opacity="0.12" />
          <stop offset="1" stop-color="#000" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="g-in-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#000" stop-opacity="0.45" />
          <stop offset="0.14" stop-color="#000" stop-opacity="0" />
          <stop offset="0.86" stop-color="#000" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.45" />
        </linearGradient>
        <linearGradient id="g-daylight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFF6D8" />
          <stop offset="0.6" stop-color="#F4D58A" />
          <stop offset="1" stop-color="#C9A86A" />
        </linearGradient>
        <filter id="g-grain" x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency="0.35 0.015" numOctaves="2" seed="5" />
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.1 0 0 0 -0.42" />
        </filter>
        <radialGradient id="g-hole" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stop-color="#3A2A17" />
          <stop offset="1" stop-color="#0E0904" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const rim = '#4A3410';

/** An engraved shape: on key bows and lock plates. */
export function EmblemShape({ emblem, x, y, r, fill, stroke }: { emblem: Emblem; x: number; y: number; r: number; fill: string; stroke?: string }) {
  const st = stroke ? { stroke, 'stroke-width': Math.max(1, r * 0.18) } : {};
  switch (emblem) {
    case 'star': {
      const pts = Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.45 : r;
        return `${x + rr * Math.cos(a)},${y + rr * Math.sin(a)}`;
      }).join(' ');
      return <polygon points={pts} fill={fill} {...st} />;
    }
    case 'heart':
      return <path d={`M${x} ${y + r * 0.85} C${x - r * 1.3} ${y - r * 0.1} ${x - r * 0.55} ${y - r * 1.05} ${x} ${y - r * 0.35} C${x + r * 0.55} ${y - r * 1.05} ${x + r * 1.3} ${y - r * 0.1} ${x} ${y + r * 0.85}z`} fill={fill} {...st} />;
    case 'diamond':
      return <polygon points={`${x},${y - r} ${x + r * 0.7},${y} ${x},${y + r} ${x - r * 0.7},${y}`} fill={fill} {...st} />;
    case 'ring':
      return <circle cx={x} cy={y} r={r * 0.75} fill="none" stroke={fill} stroke-width={r * 0.35} />;
    case 'triangle':
      return <polygon points={`${x},${y - r} ${x + r * 0.9},${y + r * 0.75} ${x - r * 0.9},${y + r * 0.75}`} fill={fill} {...st} />;
    case 'cross':
      return <path d={`M${x - r * 0.3} ${y - r} h${r * 0.6} v${r * 0.7} h${r * 0.7} v${r * 0.6} h${-r * 0.7} v${r * 0.7} h${-r * 0.6} v${-r * 0.7} h${-r * 0.7} v${-r * 0.6} h${r * 0.7}z`} fill={fill} {...st} />;
  }
}

/** Small pictures for picture codes, drawn in ink. */
export function MotifIcon({ motif, x, y, r, color = '#2B2118' }: { motif: Motif; x: number; y: number; r: number; color?: string }) {
  const s = { stroke: color, 'stroke-width': Math.max(1.2, r * 0.14), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
  switch (motif) {
    case 'sun':
      return (
        <g {...s}>
          <circle cx={x} cy={y} r={r * 0.45} fill={color} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <line key={i} x1={x + Math.cos(a) * r * 0.65} y1={y + Math.sin(a) * r * 0.65} x2={x + Math.cos(a) * r} y2={y + Math.sin(a) * r} />;
          })}
        </g>
      );
    case 'moon':
      return <path d={`M${x + r * 0.3} ${y - r * 0.9} A${r * 0.9} ${r * 0.9} 0 1 0 ${x + r * 0.3} ${y + r * 0.9} A${r * 1.1} ${r * 1.1} 0 0 1 ${x + r * 0.3} ${y - r * 0.9}z`} fill={color} />;
    case 'boat':
      return (
        <g {...s}>
          <path d={`M${x - r} ${y + r * 0.3} h${r * 2} l${-r * 0.35} ${r * 0.55} h${-r * 1.3}z`} fill={color} />
          <line x1={x} y1={y + r * 0.3} x2={x} y2={y - r} />
          <path d={`M${x} ${y - r * 0.9} l${r * 0.7} ${r * 1.0} h${-r * 0.7}z`} fill={color} />
        </g>
      );
    case 'tree':
      return (
        <g {...s}>
          <line x1={x} y1={y + r} x2={x} y2={y} />
          <circle cx={x} cy={y - r * 0.3} r={r * 0.65} fill={color} />
        </g>
      );
    case 'house':
      return <path d={`M${x - r * 0.8} ${y + r} v${-r} l${r * 0.8} ${-r * 0.8} l${r * 0.8} ${r * 0.8} v${r}z`} fill={color} />;
    case 'bird':
      return <path {...s} d={`M${x - r} ${y - r * 0.1} q${r * 0.5} ${-r * 0.6} ${r} 0 q${r * 0.5} ${-r * 0.6} ${r} 0`} />;
    case 'fish':
      return <path d={`M${x - r * 0.9} ${y} q${r * 0.7} ${-r * 0.8} ${r * 1.4} 0 q${-r * 0.7} ${r * 0.8} ${-r * 1.4} 0z M${x + r * 0.45} ${y} l${r * 0.55} ${-r * 0.45} v${r * 0.9}z`} fill={color} />;
    case 'flower':
      return (
        <g>
          {Array.from({ length: 5 }, (_, i) => {
            const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
            return <circle key={i} cx={x + Math.cos(a) * r * 0.5} cy={y + Math.sin(a) * r * 0.5} r={r * 0.38} fill={color} />;
          })}
          <circle cx={x} cy={y} r={r * 0.25} fill="#F2EFE6" />
        </g>
      );
  }
}

/** Brass escutcheon with a keyhole; the key's shape engraved above it. */
export function Keyhole({ x, y, s = 1, emblem }: { x: number; y: number; s?: number; emblem?: Emblem }) {
  return (
    <g aria-hidden="true">
      <ellipse cx={x + 2 * s} cy={y + 3 * s} rx={15 * s} ry={24 * s} fill="#000" opacity="0.18" />
      <ellipse cx={x} cy={y} rx={15 * s} ry={24 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.6 * s} />
      <ellipse cx={x - 4 * s} cy={y - 9 * s} rx={4 * s} ry={7 * s} fill="#FFF6D6" opacity="0.45" />
      {emblem && <EmblemShape emblem={emblem} x={x} y={y - 11 * s} r={5 * s} fill="url(#g-brass-dark)" />}
      <circle cx={x} cy={y + 3 * s} r={3.6 * s} fill="url(#g-hole)" />
      <path d={`M${x - 2.2 * s} ${y + 4 * s} h${4.4 * s} l${1.4 * s} ${9 * s} h${-7.2 * s}z`} fill="url(#g-hole)" />
    </g>
  );
}

/** A brass padlock with a steel shackle; the key's shape engraved on its body. */
export function Padlock({ x, y, s = 1, emblem }: { x: number; y: number; s?: number; emblem?: Emblem }) {
  return (
    <g aria-hidden="true">
      <path d={`M${x - 9 * s} ${y} v${-9 * s} a${9 * s} ${9 * s} 0 0 1 ${18 * s} 0 v${9 * s}`} fill="none" stroke="url(#g-steel)" stroke-width={4.5 * s} />
      <rect x={x - 15 * s} y={y - 1 * s} width={30 * s} height={25 * s} rx={5 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.6 * s} />
      <rect x={x - 12 * s} y={y + 1 * s} width={10 * s} height={4 * s} rx={2 * s} fill="#FFF6D6" opacity="0.45" />
      {emblem && <EmblemShape emblem={emblem} x={x} y={y + 8 * s} r={4.5 * s} fill="url(#g-brass-dark)" />}
      <circle cx={x} cy={y + 16 * s} r={2.6 * s} fill="url(#g-hole)" />
    </g>
  );
}

export type KeypadMark = { color: PropColor } | { motif: Motif } | { clock: true } | null;

/** A brass keypad plate with steel buttons; marks above the buttons when the puzzle uses them. */
export function Keypad({ x, y, s = 1, marks = [] }: { x: number; y: number; s?: number; marks?: KeypadMark[] }) {
  return (
    <g aria-hidden="true">
      <rect x={x - 22 * s + 2 * s} y={y - 30 * s + 3 * s} width={44 * s} height={60 * s} rx={6 * s} fill="#000" opacity="0.18" />
      <rect x={x - 22 * s} y={y - 30 * s} width={44 * s} height={60 * s} rx={6 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.6 * s} />
      <rect x={x - 16 * s} y={y - 25 * s} width={32 * s} height={10 * s} rx={2 * s} fill="#1E2A1E" />
      {[0, 1, 2].map((r) =>
        [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={x - 10 * s + c * 10 * s} cy={y - 6 * s + r * 10 * s} r={3.6 * s} fill="url(#g-button)" stroke="#4A5254" stroke-width={0.6 * s} />),
      )}
      {marks.length > 0 &&
        marks.map((m, i) => {
          const mx = x - ((marks.length - 1) * 11 * s) / 2 + i * 11 * s;
          const my = y - 38 * s;
          if (!m) return null;
          if ('color' in m) return <circle key={i} cx={mx} cy={my} r={4 * s} fill={colorDef(m.color).hex} stroke={rim} stroke-width={0.8 * s} />;
          if ('motif' in m) return <MotifIcon key={i} motif={m.motif} x={mx} y={my} r={4.5 * s} />;
          return <ClockIcon key={i} x={x} y={my} r={6 * s} />;
        })}
    </g>
  );
}

export function ClockIcon({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={r} fill="#F2EFE6" stroke={rim} stroke-width={r * 0.2} />
      <path d={`M${x} ${y - r * 0.6} V${y} H${x + r * 0.45}`} fill="none" stroke={rim} stroke-width={r * 0.18} />
    </g>
  );
}

/** Steel screw heads at the corners of a panel. */
export function Screws({ x, y, w, h, s = 1 }: { x: number; y: number; w: number; h: number; s?: number }) {
  const pts = [
    [x + 9 * s, y + 9 * s],
    [x + w - 9 * s, y + 9 * s],
    [x + 9 * s, y + h - 9 * s],
    [x + w - 9 * s, y + h - 9 * s],
  ];
  return (
    <g aria-hidden="true">
      {pts.map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={6 * s} fill="url(#g-steel)" stroke="#3E4648" stroke-width={0.8 * s} />
          <line x1={(cx ?? 0) - 4 * s} x2={(cx ?? 0) + 4 * s} y1={(cy ?? 0) - 1.5 * s} y2={(cy ?? 0) + 1.5 * s} stroke="#3E4648" stroke-width={1.4 * s} />
        </g>
      ))}
    </g>
  );
}

/** An empty handle socket: two holes and a paler patch where a handle used to be. */
export function Socket({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x - 5 * s} y={y - 14 * s} width={10 * s} height={28 * s} rx={4 * s} fill="#FFF6D6" opacity="0.25" />
      <circle cx={x} cy={y - 9 * s} r={2.4 * s} fill="url(#g-hole)" />
      <circle cx={x} cy={y + 9 * s} r={2.4 * s} fill="url(#g-hole)" />
    </g>
  );
}

/** A brass handle, drawn where it sticks out or lies. */
export function HandleArt({ x, y, s = 1, angle = 0 }: { x: number; y: number; s?: number; angle?: number }) {
  return (
    <g transform={`rotate(${angle} ${x} ${y})`} aria-hidden="true">
      <path d={`M${x - 14 * s} ${y} q${14 * s} ${-14 * s} ${28 * s} 0`} fill="none" stroke={rim} stroke-width={7 * s} stroke-linecap="round" />
      <path d={`M${x - 14 * s} ${y} q${14 * s} ${-14 * s} ${28 * s} 0`} fill="none" stroke="url(#g-brass)" stroke-width={4.5 * s} stroke-linecap="round" />
      <circle cx={x - 14 * s} cy={y} r={3.5 * s} fill="url(#g-brass)" stroke={rim} stroke-width={s} />
      <circle cx={x + 14 * s} cy={y} r={3.5 * s} fill="url(#g-brass)" stroke={rim} stroke-width={s} />
    </g>
  );
}

/** Dots in a 3 by 3 grid, as on dice: how a dial shows a number without digits. */
const PIP_LAYOUT: number[][] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8], [0, 2, 3, 4, 5, 6, 8], [0, 1, 2, 3, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 6, 7, 8]];

export function Pips({ x, y, r, n, color = '#2B2118' }: { x: number; y: number; r: number; n: number; color?: string }) {
  return (
    <g aria-hidden="true">
      {(PIP_LAYOUT[n] ?? []).map((i) => (
        <circle key={i} cx={x + ((i % 3) - 1) * r * 0.62} cy={y + (Math.floor(i / 3) - 1) * r * 0.62} r={r * 0.2} fill={color} />
      ))}
    </g>
  );
}

/** A brass plate with one dial per color: the bottle-counting lock. */
export function DialLock({ x, y, s = 1, n: dials, colors = [] }: { x: number; y: number; s?: number; n?: number; colors?: PropColor[] }) {
  const n = Math.max(1, dials ?? colors.length);
  const w = (n * 17 + 8) * s;
  return (
    <g aria-hidden="true">
      <rect x={x - w / 2 + 2 * s} y={y - 13 * s + 3 * s} width={w} height={26 * s} rx={5 * s} fill="#000" opacity="0.18" />
      <rect x={x - w / 2} y={y - 13 * s} width={w} height={26 * s} rx={5 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.4 * s} />
      {Array.from({ length: n }, (_, i) => {
        const c = colors[i];
        const cx = x - w / 2 + (8 + 17 * i + 8.5) * s;
        return (
          <g key={i}>
            <circle cx={cx} cy={y} r={7 * s} fill="url(#g-steel)" stroke={c ? colorDef(c).hex : rim} stroke-width={(c ? 2.6 : 1.4) * s} />
            <line x1={cx} y1={y - 6 * s} x2={cx} y2={y - 2 * s} stroke="#2B2118" stroke-width={1.2 * s} />
          </g>
        );
      })}
    </g>
  );
}

/** A small clock face set into a brass plate: the clock lock. */
export function ClockLock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x + 2 * s} cy={y + 3 * s} r={17 * s} fill="#000" opacity="0.18" />
      <circle cx={x} cy={y} r={17 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.4 * s} />
      <circle cx={x} cy={y} r={12.5 * s} fill="#F6F0DE" stroke={rim} stroke-width={0.8 * s} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 2;
        return <line key={i} x1={x + Math.cos(a) * 9.5 * s} y1={y + Math.sin(a) * 9.5 * s} x2={x + Math.cos(a) * 11.5 * s} y2={y + Math.sin(a) * 11.5 * s} stroke={rim} stroke-width={1.2 * s} />;
      })}
      <line x1={x} y1={y} x2={x - 5 * s} y2={y - 3 * s} stroke="#2B2118" stroke-width={1.6 * s} stroke-linecap="round" />
      <line x1={x} y1={y} x2={x + 7 * s} y2={y - 5 * s} stroke="#2B2118" stroke-width={1.1 * s} stroke-linecap="round" />
      <circle cx={x + 17 * s} cy={y} r={3 * s} fill="url(#g-brass-dark)" stroke={rim} stroke-width={0.6 * s} />
    </g>
  );
}

/** A brass plate with a row of picture wheels: the painting lock. */
export function WheelLock({ x, y, s = 1, n = 3, rings = [] }: { x: number; y: number; s?: number; n?: number; rings?: PropColor[] }) {
  const w = (n * 15 + 8) * s;
  return (
    <g aria-hidden="true">
      <rect x={x - w / 2 + 2 * s} y={y - 14 * s + 3 * s} width={w} height={28 * s} rx={4 * s} fill="#000" opacity="0.18" />
      <rect x={x - w / 2} y={y - 14 * s} width={w} height={28 * s} rx={4 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.4 * s} />
      {Array.from({ length: n }, (_, i) => {
        const wx = x - w / 2 + (4 + 15 * i) * s;
        return (
          <g key={i}>
            <rect x={wx + 1 * s} y={y - 10 * s} width={13 * s} height={20 * s} rx={2 * s} fill="#E9E2C8" stroke={rings[i] ? colorDef(rings[i]).hex : rim} stroke-width={(rings[i] ? 2.2 : 0.8) * s} />
            <MotifIcon motif={MOTIFS[(i * 3 + 1) % MOTIFS.length] ?? 'sun'} x={wx + 7.5 * s} y={y} r={4.5 * s} color="#5A4A33" />
          </g>
        );
      })}
    </g>
  );
}

/** A brass plate with four arrow buttons, up, down, left and right: the route lock. */
export function ArrowLock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const tri = (dx: number, dy: number) => {
    const cx = x + dx * 8.5 * s;
    const cy = y + dy * 8.5 * s;
    const r = 4.2 * s;
    // A small triangle pointing (dx, dy).
    const px = -dy;
    const py = dx;
    return `M${cx + dx * r} ${cy + dy * r} L${cx - dx * r * 0.7 + px * r} ${cy - dy * r * 0.7 + py * r} L${cx - dx * r * 0.7 - px * r} ${cy - dy * r * 0.7 - py * r} Z`;
  };
  return (
    <g aria-hidden="true">
      <rect x={x - 18 * s + 2 * s} y={y - 18 * s + 3 * s} width={36 * s} height={36 * s} rx={6 * s} fill="#000" opacity="0.18" />
      <rect x={x - 18 * s} y={y - 18 * s} width={36 * s} height={36 * s} rx={6 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.4 * s} />
      {[
        [0, -1],
        [0, 1],
        [-1, 0],
        [1, 0],
      ].map(([dx = 0, dy = 0]) => (
        <path key={`${dx}${dy}`} d={tri(dx, dy)} fill="url(#g-steel)" stroke="#3E4648" stroke-width={0.8 * s} />
      ))}
      <circle cx={x} cy={y} r={2.5 * s} fill="url(#g-brass-dark)" />
    </g>
  );
}

/** A toothed gear wheel, centred on (x, y), with a hole for its peg. */
export function GearShape({ x, y, r, teeth, fill = 'url(#g-brass)', stroke = rim, angle = 0 }: { x: number; y: number; r: number; teeth: number; fill?: string; stroke?: string; angle?: number }) {
  const pts: string[] = [];
  const depth = r * 0.18;
  for (let i = 0; i < teeth * 4; i++) {
    const a = ((angle + (i / (teeth * 4)) * 360) * Math.PI) / 180;
    const rr = i % 4 < 2 ? r : r - depth;
    pts.push(`${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`);
  }
  return (
    <g aria-hidden="true">
      <polygon points={pts.join(' ')} fill={fill} stroke={stroke} stroke-width={Math.max(0.8, r * 0.05)} stroke-linejoin="round" />
      <circle cx={x} cy={y} r={r * 0.55} fill="none" stroke={stroke} stroke-width={Math.max(0.6, r * 0.04)} opacity="0.5" />
      <circle cx={x} cy={y} r={r * 0.16} fill="url(#g-hole)" />
    </g>
  );
}

/** A brass plate with a row of color wheels, each perhaps with a small picture above it. */
export function ColorWheelLock({ x, y, s = 1, marks = [] }: { x: number; y: number; s?: number; marks?: KeypadMark[] }) {
  const n = Math.max(1, marks.length);
  const w = (n * 15 + 8) * s;
  const start = ['red', 'blue', 'green', 'yellow'] as const;
  return (
    <g aria-hidden="true">
      <rect x={x - w / 2 + 2 * s} y={y - 16 * s + 3 * s} width={w} height={32 * s} rx={4 * s} fill="#000" opacity="0.18" />
      <rect x={x - w / 2} y={y - 16 * s} width={w} height={32 * s} rx={4 * s} fill="url(#g-brass)" stroke={rim} stroke-width={1.4 * s} />
      {Array.from({ length: n }, (_, i) => {
        const cx = x - w / 2 + (4 + 15 * i + 7.5) * s;
        const m = marks[i];
        return (
          <g key={i}>
            {m && 'motif' in m && <MotifIcon motif={m.motif} x={cx} y={y - 10 * s} r={3.4 * s} color="#4A3410" />}
            <circle cx={cx} cy={y + 3 * s} r={6 * s} fill={colorDef(start[(i + 1) % 4]).hex} stroke={rim} stroke-width={0.8 * s} />
          </g>
        );
      })}
    </g>
  );
}
