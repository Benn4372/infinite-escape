// Placeholder art for milestone 1: flat shapes in the lab palette.
// These are replaced by the chosen free asset family later; the layout,
// hit areas and clue plaques stay the same.

import type { ObjectKind } from '../core/types';
import { FLOOR_Y, LAB } from './theme';

export interface Shape {
  w: number;
  h: number;
  /** Wall objects hang; floor objects stand on the floor line. */
  wall: boolean;
}

export const SHAPES: Record<ObjectKind, Shape> = {
  'exit-door': { w: 200, h: 470, wall: false },
  cabinet: { w: 170, h: 290, wall: false },
  locker: { w: 120, h: 390, wall: false },
  safe: { w: 160, h: 170, wall: false },
  toolbox: { w: 160, h: 100, wall: false },
  'filing-cabinet': { w: 130, h: 270, wall: false },
  crate: { w: 170, h: 150, wall: false },
  desk: { w: 210, h: 165, wall: false },
  plant: { w: 110, h: 210, wall: false },
  bookshelf: { w: 180, h: 370, wall: false },
  workbench: { w: 210, h: 175, wall: false },
  'specimen-tank': { w: 160, h: 310, wall: false },
  painting: { w: 160, h: 120, wall: true },
  poster: { w: 150, h: 200, wall: true },
  clock: { w: 150, h: 150, wall: true },
  whiteboard: { w: 210, h: 160, wall: true },
  'wall-shelf': { w: 200, h: 20, wall: true },
};

const WALL_CENTER_Y = 330;
const SHELF_Y = 470;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Sizing for an object: paintings scale with `size` (percent) and hang at `height` (0 = highest). */
export function boxFor(o: { kind: ObjectKind; size?: number; height?: number }, cx: number): Box {
  const s = SHAPES[o.kind];
  if (o.kind === 'painting') {
    const scale = (o.size ?? 100) / 100;
    const w = s.w * scale;
    const h = s.h * scale;
    const cy = 210 + (o.height ?? 1) * 70;
    return { x: cx - w / 2, y: cy - h / 2, w, h };
  }
  if (o.kind === 'wall-shelf') return { x: cx - s.w / 2, y: SHELF_Y, w: s.w, h: s.h };
  const y = s.wall ? WALL_CENTER_Y - s.h / 2 : FLOOR_Y - s.h;
  return { x: cx - s.w / 2, y, w: s.w, h: s.h };
}

/** Where a surface clue's plaque goes on the object. */
export function plaqueFor(kind: ObjectKind, b: Box): Box {
  if (kind === 'painting') return { x: b.x + b.w - 46, y: b.y + b.h - 42, w: 38, h: 34 };
  const pw = Math.min(b.w - 28, 170);
  const ph = 52;
  if (kind === 'clock') return { x: b.x + (b.w - pw) / 2, y: b.y + b.h + 10, w: pw, h: ph };
  return { x: b.x + (b.w - pw) / 2, y: b.y + b.h / 2 - ph / 2, w: pw, h: ph };
}

/** The line props stand on, for objects that can hold them. */
export function propLine(kind: ObjectKind, b: Box): { y: number; x0: number; x1: number } {
  if (kind === 'wall-shelf') return { y: b.y, x0: b.x + 10, x1: b.x + b.w - 10 };
  return { y: b.y, x0: b.x + 14, x1: b.x + b.w - 14 };
}

const stroke = { stroke: LAB.dark, 'stroke-width': 4, 'stroke-linejoin': 'round' } as const;

function Padlock({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <path d={`M${x - 10} ${y} v-10 a10 10 0 0 1 20 0 v10`} fill="none" stroke={LAB.dark} stroke-width="4" />
      <rect x={x - 15} y={y} width="30" height="24" rx="3" fill={LAB.light} {...stroke} />
    </g>
  );
}

function Keypad({ x, y }: { x: number; y: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x - 22} y={y - 28} width="44" height="56" rx="4" fill={LAB.light} {...stroke} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={x - 13 + c * 16} y={y - 18 + r * 15} width="10" height="9" fill={LAB.dark} />),
      )}
    </g>
  );
}

export interface ArtProps {
  kind: ObjectKind;
  box: Box;
  open: boolean;
  lock: 'code' | 'key' | null;
}

export function ObjectArt({ kind, box: b, open, lock }: ArtProps) {
  const s = SHAPES[kind];
  const shadow = s.wall ? null : (
    <ellipse cx={b.x + b.w / 2} cy={FLOOR_Y + 4} rx={b.w * 0.55} ry="12" fill={LAB.dark} opacity="0.18" />
  );
  const body = (fill: string = LAB.mid) => <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill={fill} {...stroke} />;
  const lockMark = lock === 'code' ? <Keypad x={b.x + b.w - 34} y={b.y + b.h / 2} /> : lock === 'key' ? <Padlock x={b.x + b.w - 30} y={b.y + b.h / 2} /> : null;
  const interior = open ? <rect x={b.x + 12} y={b.y + 12} width={b.w - 24} height={b.h - 24} fill={LAB.dark} /> : null;

  switch (kind) {
    case 'exit-door':
      return (
        <g>
          {shadow}
          <rect x={b.x - 14} y={b.y - 14} width={b.w + 28} height={b.h + 14} fill={LAB.dark} />
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={open ? LAB.dark : LAB.mid} {...stroke} />
          {!open && <rect x={b.x + 24} y={b.y + 30} width={b.w - 48} height="90" fill={LAB.wall} {...stroke} />}
          <text x={b.x + b.w / 2} y={b.y + 88} text-anchor="middle" font-size="34" font-weight="700" fill={LAB.dark}>
            EXIT
          </text>
          {!open && (lock === 'code' ? <Keypad x={b.x + b.w - 40} y={b.y + 270} /> : <Padlock x={b.x + b.w - 36} y={b.y + 262} />)}
        </g>
      );
    case 'cabinet':
    case 'locker':
    case 'filing-cabinet':
    case 'safe':
      return (
        <g>
          {shadow}
          {body()}
          {interior}
          {!open && kind === 'filing-cabinet' && [1, 2, 3].map((i) => (
            <line key={i} x1={b.x} x2={b.x + b.w} y1={b.y + (b.h / 4) * i} y2={b.y + (b.h / 4) * i} {...stroke} />
          ))}
          {!open && kind === 'locker' && [0, 1, 2].map((i) => (
            <line key={i} x1={b.x + 25} x2={b.x + b.w - 25} y1={b.y + 30 + i * 14} y2={b.y + 30 + i * 14} stroke={LAB.dark} stroke-width="4" />
          ))}
          {!open && kind === 'cabinet' && <line x1={b.x + b.w / 2} x2={b.x + b.w / 2} y1={b.y} y2={b.y + b.h} {...stroke} />}
          {!open && kind === 'safe' && <circle cx={b.x + b.w / 2 - 14} cy={b.y + b.h / 2} r="26" fill={LAB.light} {...stroke} />}
          {!open && lockMark}
        </g>
      );
    case 'toolbox':
    case 'crate':
      return (
        <g>
          {shadow}
          {kind === 'toolbox' && <path d={`M${b.x + 45} ${b.y} v-24 h${b.w - 90} v24`} fill="none" stroke={LAB.dark} stroke-width="8" />}
          {body(kind === 'crate' ? LAB.wall : LAB.mid)}
          {kind === 'crate' && <path d={`M${b.x} ${b.y} L${b.x + b.w} ${b.y + b.h} M${b.x + b.w} ${b.y} L${b.x} ${b.y + b.h}`} {...stroke} />}
          {interior}
          {!open && lockMark}
        </g>
      );
    case 'desk':
    case 'workbench':
      return (
        <g>
          {shadow}
          <rect x={b.x} y={b.y} width={b.w} height="26" fill={kind === 'desk' ? LAB.mid : LAB.wall} {...stroke} />
          <rect x={b.x + 12} y={b.y + 26} width="18" height={b.h - 26} fill={LAB.dark} />
          <rect x={b.x + b.w - 30} y={b.y + 26} width="18" height={b.h - 26} fill={LAB.dark} />
          {kind === 'desk' && <rect x={b.x + b.w - 100} y={b.y + 26} width="70" height="70" fill={LAB.mid} {...stroke} />}
        </g>
      );
    case 'plant':
      return (
        <g>
          {shadow}
          <path d={`M${b.x + 20} ${b.y + 120} h${b.w - 40} l-12 ${b.h - 120} h${-(b.w - 64)} z`} fill={LAB.mid} {...stroke} />
          <ellipse cx={b.x + b.w / 2} cy={b.y + 60} rx={b.w / 2} ry="62" fill={LAB.dark} />
        </g>
      );
    case 'bookshelf':
      return (
        <g>
          {shadow}
          {body(LAB.wall)}
          {[1, 2, 3].map((i) => (
            <line key={i} x1={b.x} x2={b.x + b.w} y1={b.y + (b.h / 4) * i} y2={b.y + (b.h / 4) * i} {...stroke} />
          ))}
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((k) => (
              <rect key={`${row}${k}`} x={b.x + 14 + k * 30} y={b.y + 18 + row * (b.h / 4)} width="20" height={b.h / 4 - 26} fill={k % 2 ? LAB.mid : LAB.dark} />
            )),
          )}
        </g>
      );
    case 'specimen-tank':
      return (
        <g>
          {shadow}
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="20" fill={LAB.light} {...stroke} />
          <rect x={b.x} y={b.y + b.h - 50} width={b.w} height="50" fill={LAB.mid} {...stroke} />
          <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2 - 20} rx="34" ry="60" fill={LAB.mid} opacity="0.6" />
        </g>
      );
    case 'painting':
    case 'poster':
    case 'whiteboard':
      return (
        <g>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={kind === 'whiteboard' ? LAB.light : kind === 'painting' ? LAB.mid : LAB.light} {...stroke} />
          {kind === 'painting' && (
            <path
              d={`M${b.x + 8} ${b.y + b.h - 8} L${b.x + b.w * 0.32} ${b.y + b.h * 0.45} L${b.x + b.w * 0.52} ${b.y + b.h * 0.7} L${b.x + b.w * 0.72} ${b.y + b.h * 0.35} L${b.x + b.w - 8} ${b.y + b.h - 8} z`}
              fill={LAB.wall}
            />
          )}
          {kind === 'poster' && <rect x={b.x + 18} y={b.y + 18} width={b.w - 36} height="40" fill={LAB.mid} />}
        </g>
      );
    case 'wall-shelf':
      return (
        <g>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={LAB.mid} {...stroke} />
          <path d={`M${b.x + 24} ${b.y + b.h} l16 26 M${b.x + b.w - 24} ${b.y + b.h} l-16 26`} stroke={LAB.dark} stroke-width="6" />
        </g>
      );
    case 'clock':
      return (
        <g>
          <circle cx={b.x + b.w / 2} cy={b.y + b.h / 2} r={b.w / 2} fill={LAB.light} {...stroke} />
          <path d={`M${b.x + b.w / 2} ${b.y + 28} V${b.y + b.h / 2} H${b.x + b.w / 2 + 40}`} fill="none" stroke={LAB.dark} stroke-width="6" />
        </g>
      );
  }
}
