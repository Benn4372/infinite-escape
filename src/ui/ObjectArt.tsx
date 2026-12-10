// Placeholder art: flat shapes in the lab palette. These are replaced by the
// chosen free asset family later; layout, hit areas and clue plaques stay.

import type { Frame, ObjectKind } from '../core/types';
import { fitRect, fracRect, pieceFor, pieceUrl, type Piece } from './glitchArt';
import { FLOOR_Y, LAB } from './theme';

export interface Shape {
  w: number;
  h: number;
  /** Wall objects hang; floor objects stand on the floor line. */
  wall: boolean;
}

export const SHAPES: Record<ObjectKind, Shape> = {
  'exit-door': { w: 220, h: 280, wall: false },
  cabinet: { w: 158, h: 200, wall: false },
  locker: { w: 190, h: 235, wall: false },
  safe: { w: 161, h: 105, wall: false },
  toolbox: { w: 136, h: 170, wall: false },
  'filing-cabinet': { w: 183, h: 225, wall: false },
  crate: { w: 123, h: 120, wall: false },
  desk: { w: 185, h: 109, wall: false },
  plant: { w: 86, h: 190, wall: false },
  bookshelf: { w: 191, h: 250, wall: false },
  workbench: { w: 170, h: 125, wall: false },
  'specimen-tank': { w: 176, h: 250, wall: false },
  // Up to 148% for order puzzles: 120 wide stays inside one 192-unit slot.
  painting: { w: 120, h: 90, wall: true },
  poster: { w: 140, h: 190, wall: true },
  clock: { w: 140, h: 140, wall: true },
  whiteboard: { w: 180, h: 150, wall: true },
  'wall-shelf': { w: 180, h: 24, wall: true },
  'wall-panel': { w: 111, h: 140, wall: true },
};

const WALL_CENTER_Y = 330;
const SHELF_Y = 470;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Sizing in the room: paintings scale with `size` (percent) and hang at `height` (0 = highest). */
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

/** Where a surface clue's plaque goes on the object, in the room view. */
export function plaqueFor(kind: ObjectKind, b: Box): Box {
  if (kind === 'painting') return { x: b.x + b.w - 44, y: b.y + b.h - 40, w: 36, h: 32 };
  if (kind === 'desk' || kind === 'workbench') return { x: b.x + 20, y: b.y + 2, w: b.w - 40, h: 20 };
  const pw = Math.min(b.w - 28, 170);
  const ph = 52;
  return { x: b.x + (b.w - pw) / 2, y: b.y + b.h / 2 - ph / 2, w: pw, h: ph };
}

/** The line props stand on, for objects that can hold them. */
export function propLine(kind: ObjectKind, b: Box): { y: number; x0: number; x1: number } {
  // Props stand on the plank, below the shelf's brackets.
  if (kind === 'wall-shelf') return { y: b.y + b.h * 0.62, x0: b.x + 10, x1: b.x + b.w - 10 };
  return { y: b.y, x0: b.x + 14, x1: b.x + b.w - 14 };
}

export type FixtureLook = 'keypad' | 'keyhole' | 'padlock' | 'screws' | 'nails';

const stroke = { stroke: LAB.dark, 'stroke-width': 4, 'stroke-linejoin': 'round' } as const;

export function Padlock({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g aria-hidden="true">
      <path d={`M${x - 10 * s} ${y} v${-10 * s} a${10 * s} ${10 * s} 0 0 1 ${20 * s} 0 v${10 * s}`} fill="none" stroke={LAB.dark} stroke-width={4 * s} />
      <rect x={x - 15 * s} y={y} width={30 * s} height={24 * s} rx={3 * s} fill={LAB.light} stroke={LAB.dark} stroke-width={4 * s} />
    </g>
  );
}

export function Keyhole({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g aria-hidden="true">
      <circle cx={x} cy={y} r={16 * s} fill={LAB.light} stroke={LAB.dark} stroke-width={3 * s} />
      <circle cx={x} cy={y - 3 * s} r={4 * s} fill={LAB.dark} />
      <path d={`M${x - 3 * s} ${y} h${6 * s} l${2 * s} ${9 * s} h${-10 * s} z`} fill={LAB.dark} />
    </g>
  );
}

export function Keypad({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g aria-hidden="true">
      <rect x={x - 22 * s} y={y - 28 * s} width={44 * s} height={56 * s} rx={4 * s} fill={LAB.light} stroke={LAB.dark} stroke-width={4 * s} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}${c}`} x={x - 13 * s + c * 16 * s} y={y - 18 * s + r * 15 * s} width={10 * s} height={9 * s} fill={LAB.dark} />),
      )}
    </g>
  );
}

function Screws({ b }: { b: Box }) {
  return (
    <g aria-hidden="true">
      {[
        [b.x + 12, b.y + 12],
        [b.x + b.w - 12, b.y + 12],
        [b.x + 12, b.y + b.h - 12],
        [b.x + b.w - 12, b.y + b.h - 12],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="7" fill={LAB.light} stroke={LAB.dark} stroke-width="2" />
          <line x1={(cx ?? 0) - 4} x2={(cx ?? 0) + 4} y1={cy} y2={cy} stroke={LAB.dark} stroke-width="2" />
        </g>
      ))}
    </g>
  );
}

export interface ArtProps {
  kind: ObjectKind;
  box: Box;
  open: boolean;
  lock: FixtureLook | null;
  /** Paintings only: the frame style that groups an order puzzle's paintings. */
  frame?: Frame;
  /** Searchable objects: which parts (drawers, shelves, the pot) are searched. */
  searched?: boolean[];
  /** Exit door: its real locks, so the room view matches the close-up. */
  fixtures?: { look: FixtureLook; open: boolean }[];
  /** Which art variant to use (from the object's id), so both views agree. */
  variant?: number;
}

/** A small mark showing a lock is open, the same idea as the close-up's "open" tag. */
function OpenMark({ x, y }: { x: number; y: number }) {
  return <rect aria-hidden="true" x={x - 14} y={y + 30} width="28" height="10" rx="3" fill={LAB.light} stroke={LAB.dark} stroke-width="2" />;
}

function PaintingFrame({ b, frame }: { b: Box; frame?: Frame }) {
  if (!frame) return null;
  const k = Math.max(6, b.w * 0.07);
  if (frame === 'double') {
    return (
      <g aria-hidden="true" fill="none" stroke={LAB.dark}>
        <rect x={b.x - k} y={b.y - k} width={b.w + 2 * k} height={b.h + 2 * k} stroke-width={k * 0.35} />
        <rect x={b.x - k * 0.25} y={b.y - k * 0.25} width={b.w + k * 0.5} height={b.h + k * 0.5} stroke-width={k * 0.35} />
      </g>
    );
  }
  return (
    <rect aria-hidden="true" x={b.x - k / 2} y={b.y - k / 2} width={b.w + k} height={b.h + k} fill="none" stroke={frame === 'black' ? LAB.dark : LAB.light} stroke-width={k} />
  );
}

/** Where a searchable object's parts are, in a given box. Shared by room view and close-up. */
export function partBoxes(kind: ObjectKind, box: Box, count: number, variant = 0): Box[] {
  const piece = pieceFor(kind, variant);
  const parts = piece?.parts;
  const b = piece ? fitRect(piece, box) : box;
  if (parts) return Array.from({ length: count }, (_, i) => fracRect(b, parts[Math.min(i, parts.length - 1)] as NonNullable<Piece['parts']>[number]));
  return Array.from({ length: count }, (_, i) => ({ x: b.x + b.w * 0.6, y: b.y + (b.h / count) * i, w: b.w * 0.35, h: b.h / count - 4 }));
}

/** Where a container's door is, in a given box. */
export function doorBox(kind: ObjectKind, box: Box, variant = 0): Box {
  const piece = pieceFor(kind, variant);
  const d = piece?.door;
  const b = piece ? fitRect(piece, box) : box;
  return d ? fracRect(b, d) : { x: b.x + 12, y: b.y + 12, w: b.w - 24, h: b.h - 24 };
}

/** Where a lock fixture sits, in a given box. */
export function lockPoint(kind: ObjectKind, box: Box, variant = 0): { x: number; y: number } {
  const piece = pieceFor(kind, variant);
  const l = piece?.lock;
  const b = piece ? fitRect(piece, box) : box;
  return l ? { x: b.x + b.w * l.x, y: b.y + b.h * l.y } : { x: b.x + b.w - 34, y: b.y + b.h / 2 };
}

/** A Glitch piece drawn into a rectangle, cropped to its painted area. */
export function PieceImage({ piece, r }: { piece: Piece; r: Box }) {
  const [x0, y0, x1, y1] = piece.crop;
  return (
    <svg x={r.x} y={r.y} width={r.w} height={r.h} viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="none" overflow="visible">
      <image href={pieceUrl(piece)} x="0" y="0" width={piece.size[0]} height={piece.size[1]} />
    </svg>
  );
}

function PieceArt({ piece, kind, box, open, lock, searched, fixtures, variant = 0 }: ArtProps & { piece: Piece }) {
  const wall = SHAPES[kind].wall;
  const b = fitRect(piece, box);
  const s = Math.max(0.6, Math.min(1.6, b.h / 220));
  const lp = lockPoint(kind, box, variant);
  return (
    <g>
      {!wall && <ellipse cx={b.x + b.w / 2} cy={FLOOR_Y + 4} rx={b.w * 0.5} ry="11" fill={LAB.dark} opacity="0.18" />}
      <PieceImage piece={piece} r={b} />
      {/* Searched drawers and shelves show as dark openings, in both views. */}
      {searched?.map((done, i) => {
        if (!done) return null;
        const r = partBoxes(kind, box, searched.length, variant).at(i) as Box;
        // The vase opens as an oval; drawers and shelves as rectangles.
        return kind === 'plant' ? (
          <ellipse key={i} cx={r.x + r.w / 2} cy={r.y + r.h / 2} rx={r.w / 2} ry={r.h / 2} fill={LAB.dark} opacity="0.85" />
        ) : (
          <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx="3" fill={LAB.dark} opacity="0.82" />
        );
      })}
      {open && kind !== 'exit-door' && (() => {
        const d = doorBox(kind, box, variant);
        return kind === 'crate' ? (
          <ellipse cx={d.x + d.w / 2} cy={d.y + d.h / 2} rx={d.w / 2} ry={d.h / 2} fill={LAB.dark} opacity="0.92" />
        ) : (
          <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="3" fill={LAB.dark} opacity="0.9" />
        );
      })()}
      {open && kind === 'exit-door' && <rect x={b.x + b.w * 0.12} y={b.y + b.h * 0.06} width={b.w * 0.76} height={b.h * 0.92} fill={LAB.dark} />}
      {!open && lock === 'keypad' && <Keypad x={lp.x} y={lp.y} s={s} />}
      {!open && lock === 'keyhole' && <Keyhole x={lp.x} y={lp.y} s={s} />}
      {!open && lock === 'padlock' && <Padlock x={lp.x} y={lp.y} s={s} />}
      {!open && lock === 'screws' && <Screws b={doorBox(kind, box, variant)} />}
      {!open && lock === 'nails' && [0.25, 0.5, 0.75].map((f) => <circle key={f} cx={b.x + b.w * f} cy={b.y + b.h * 0.08} r={4 * s} fill={LAB.dark} />)}
      {!open &&
        kind === 'exit-door' &&
        (fixtures ?? []).map((f, i) => {
          const fx = b.x + b.w * (i % 2 ? 0.68 : 0.36);
          const fy = b.y + b.h * (0.32 + Math.floor(i / 2) * 0.24);
          return (
            <g key={i}>
              {f.look === 'keypad' ? <Keypad x={fx} y={fy} s={s * 0.7} /> : f.look === 'padlock' ? <Padlock x={fx} y={fy} s={s * 0.8} /> : <Keyhole x={fx} y={fy} s={s * 0.8} />}
              {f.open && <OpenMark x={fx} y={fy} />}
            </g>
          );
        })}
    </g>
  );
}

export function ObjectArt(props: ArtProps) {
  const piece = pieceFor(props.kind, props.variant);
  if (piece) return <PieceArt {...props} piece={piece} />;
  return <FlatArt {...props} />;
}

function FlatArt({ kind, box: b, open, lock, frame, searched, fixtures }: ArtProps) {
  const s = SHAPES[kind];
  const shadow = s.wall ? null : <ellipse cx={b.x + b.w / 2} cy={FLOOR_Y + 4} rx={b.w * 0.55} ry="12" fill={LAB.dark} opacity="0.18" />;
  const body = (fill: string = LAB.mid) => <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill={fill} {...stroke} />;
  const mark =
    lock === 'keypad' ? <Keypad x={b.x + b.w - 34} y={b.y + b.h / 2} /> : lock === 'keyhole' ? <Keyhole x={b.x + b.w - 28} y={b.y + b.h / 2} /> : lock === 'padlock' ? <Padlock x={b.x + b.w - 30} y={b.y + b.h / 2} /> : null;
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
          {!open &&
            (fixtures ?? []).map((f, i) => {
              const fx = i % 2 ? b.x + b.w - 50 : b.x + 50;
              const fy = b.y + 190 + Math.floor(i / 2) * 110;
              return (
                <g key={i}>
                  {f.look === 'keypad' ? <Keypad x={fx} y={fy} /> : f.look === 'padlock' ? <Padlock x={fx} y={fy} /> : <Keyhole x={fx} y={fy} />}
                  {f.open && <OpenMark x={fx} y={fy} />}
                </g>
              );
            })}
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
          {!open && kind === 'filing-cabinet' && [1, 2, 3].map((i) => <line key={i} x1={b.x} x2={b.x + b.w} y1={b.y + (b.h / 4) * i} y2={b.y + (b.h / 4) * i} {...stroke} />)}
          {!open && kind === 'locker' && [0, 1, 2].map((i) => <line key={i} x1={b.x + 25} x2={b.x + b.w - 25} y1={b.y + 30 + i * 14} y2={b.y + 30 + i * 14} stroke={LAB.dark} stroke-width="4" />)}
          {!open && kind === 'cabinet' && <line x1={b.x + b.w / 2} x2={b.x + b.w / 2} y1={b.y} y2={b.y + b.h} {...stroke} />}
          {!open && kind === 'safe' && <circle cx={b.x + b.w / 2 - 14} cy={b.y + b.h / 2} r="26" fill={LAB.light} {...stroke} />}
          {!open && mark}
        </g>
      );
    case 'toolbox':
    case 'crate':
      return (
        <g>
          {shadow}
          {kind === 'toolbox' && <path d={`M${b.x + 45} ${b.y} v-24 h${b.w - 90} v24`} fill="none" stroke={LAB.dark} stroke-width="8" />}
          {body(kind === 'crate' ? LAB.wall : LAB.mid)}
          {kind === 'crate' && !open && <path d={`M${b.x} ${b.y} L${b.x + b.w} ${b.y + b.h} M${b.x + b.w} ${b.y} L${b.x} ${b.y + b.h}`} {...stroke} />}
          {kind === 'crate' && !open && lock === 'nails' && [0.15, 0.5, 0.85].map((f) => <circle key={f} cx={b.x + b.w * f} cy={b.y + 8} r="4" fill={LAB.dark} />)}
          {interior}
          {!open && mark}
        </g>
      );
    case 'wall-panel':
      return (
        <g>
          {body(LAB.wall)}
          {open ? interior : [1, 2, 3, 4].map((i) => <line key={i} x1={b.x + 26} x2={b.x + b.w - 26} y1={b.y + i * (b.h / 5)} y2={b.y + i * (b.h / 5)} stroke={LAB.mid} stroke-width="6" />)}
          {!open && lock === 'screws' && <Screws b={b} />}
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
          {(searched && searched.length ? searched : [false]).map((done, i, all) => {
            const top = b.y + 26;
            const h = (b.h - 40) / all.length;
            return <rect key={i} x={b.x + b.w - 100} y={top + i * h} width="70" height={h - 4} fill={done ? LAB.dark : LAB.mid} {...stroke} />;
          })}
        </g>
      );
    case 'plant':
      return (
        <g>
          {shadow}
          <path d={`M${b.x + 20} ${b.y + 120} h${b.w - 40} l-12 ${b.h - 120} h${-(b.w - 64)} z`} fill={LAB.mid} {...stroke} />
          <ellipse cx={b.x + b.w / 2} cy={b.y + 60} rx={b.w / 2} ry="62" fill={LAB.dark} />
          {searched?.[0] && <ellipse cx={b.x + b.w / 2} cy={b.y + 122} rx={b.w * 0.3} ry="10" fill={LAB.wall} stroke={LAB.dark} stroke-width="2" />}
        </g>
      );
    case 'bookshelf':
      return (
        <g>
          {shadow}
          {body(LAB.wall)}
          {[1, 2, 3].map((i) => <line key={i} x1={b.x} x2={b.x + b.w} y1={b.y + (b.h / 4) * i} y2={b.y + (b.h / 4) * i} {...stroke} />)}
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((k) => (
              <rect
                key={`${row}${k}`}
                x={b.x + 14 + k * 30}
                y={b.y + 18 + row * (b.h / 4) + (searched?.[row] ? (b.h / 4 - 26) * 0.55 : 0)}
                width="20"
                height={searched?.[row] ? (b.h / 4 - 26) * 0.45 : b.h / 4 - 26}
                fill={k % 2 ? LAB.mid : LAB.dark}
              />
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
          <ellipse cx={b.x + b.w / 2} cy={b.y + b.h / 2 - 20} rx={b.w * 0.22} ry={b.h * 0.2} fill={LAB.mid} opacity="0.6" />
        </g>
      );
    case 'painting':
    case 'poster':
    case 'whiteboard':
      return (
        <g>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={kind === 'painting' ? LAB.mid : LAB.light} {...stroke} />
          {kind === 'painting' && (
            <path
              d={`M${b.x + 8} ${b.y + b.h - 8} L${b.x + b.w * 0.32} ${b.y + b.h * 0.45} L${b.x + b.w * 0.52} ${b.y + b.h * 0.7} L${b.x + b.w * 0.72} ${b.y + b.h * 0.35} L${b.x + b.w - 8} ${b.y + b.h - 8} z`}
              fill={LAB.wall}
            />
          )}
          {kind === 'poster' && <rect x={b.x + 18} y={b.y + 18} width={b.w - 36} height={b.h * 0.2} fill={LAB.mid} />}
          {kind === 'painting' && <PaintingFrame b={b} frame={frame} />}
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
          <path d={`M${b.x + b.w / 2} ${b.y + b.h * 0.2} V${b.y + b.h / 2} H${b.x + b.w * 0.75}`} fill="none" stroke={LAB.dark} stroke-width="6" />
        </g>
      );
  }
}
