// Object art. Furniture is drawn from the Glitch set (glitchArt.ts); paintings,
// notices and the clock are drawn here. Both the room view and the close-up
// draw every object through <ObjectArt>, with the same state, so whatever
// changes up close (a drawer pulled out, a door swung open, a painting lifted,
// a cabinet slid aside) shows the same way from across the room.

import { useEffect, useState } from 'preact/hooks';
import { colorDef } from '../core/markers';
import type { Dir, Emblem, ItemDef, Motif, ObjectKind, Paint, PropColor, Scene } from '../core/types';
import { fitRect, fracRect, insideOf, NICHE, pieceFor, pieceUrl, type Frac, type Inside, type Piece } from './glitchArt';
import { ArrowLock, ClockLock, ColorWheelLock, DialLock, GearShape, HandleArt, Keyhole, MotifIcon, Padlock, Screws, Socket, WheelLock, type KeypadMark } from './Locks';
import { cylinderOf, FlowerpotArt, MusicBoxArt, winderPoint } from './Curios';
import { Glyph } from './Curios';
import { alcoveOf, easelDrawer, EaselArt, FloorKeyArt, MouseHoleArt, ShutterArt, StainedGlassArt, TallClockArt, TelescopeArt } from './Makings';
import { BuntingArt, ChandelierArt, crystalsOf, DrainArt, LampArt, LeaningArt, LyingLadder, WinchArt, WindowArt } from './Fittings';
import { ChimneyArt, FireplaceArt, hearthOf, MirrorArt, SinkArt, StoveArt, UrnArt, urnNeck, type Drawing } from './Household';
import { BookRowArt, InkScribbles, keyboardOf, KeypadLock, PianoArt, pianoLidOf, PortraitArt } from './Parlour';
import { BasinArt, bowlOf, FuseBoxArt, fuseSlot, ValveBoardArt, type Valve } from './Systems';
import { FLOOR_Y, LAB } from './theme';

export { Keyhole, Padlock };

export interface Shape {
  w: number;
  h: number;
  /** Wall objects hang; floor objects stand on the floor line. */
  wall: boolean;
  /** Lies on the open floor in front: rugs, footprints, a floorboard. */
  ground?: boolean;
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
  painting: { w: 130, h: 98, wall: true },
  poster: { w: 140, h: 190, wall: true },
  clock: { w: 120, h: 120, wall: true },
  whiteboard: { w: 180, h: 150, wall: true },
  'wall-shelf': { w: 180, h: 24, wall: true },
  'wall-panel': { w: 111, h: 140, wall: true },
  dumbwaiter: { w: 170, h: 170, wall: true },
  'gear-box': { w: 160, h: 170, wall: true },
  'fuse-box': { w: 130, h: 170, wall: true },
  'valve-panel': { w: 176, h: 180, wall: true },
  basin: { w: 200, h: 130, wall: false },
  portrait: { w: 104, h: 134, wall: true },
  piano: { w: 300, h: 236, wall: false },
  'book-row': { w: 180, h: 96, wall: true },
  'music-box': { w: 150, h: 190, wall: false },
  flowerpot: { w: 130, h: 200, wall: false },
  sink: { w: 190, h: 150, wall: false },
  cookstove: { w: 170, h: 200, wall: false },
  mirror: { w: 110, h: 150, wall: true },
  urn: { w: 96, h: 200, wall: false },
  chimney: { w: 170, h: 420, wall: false },
  fireplace: { w: 220, h: 170, wall: false },
  window: { w: 136, h: 190, wall: true },
  lamp: { w: 110, h: 270, wall: false },
  drain: { w: 130, h: 56, wall: false, ground: true },
  winch: { w: 140, h: 150, wall: false },
  chandelier: { w: 190, h: 440, wall: true },
  bunting: { w: 184, h: 120, wall: true },
  leaning: { w: 120, h: 300, wall: false },
  lying: { w: 360, h: 74, wall: false, ground: true },
  mousehole: { w: 110, h: 64, wall: false },
  floorkey: { w: 110, h: 44, wall: false, ground: true },
  tallclock: { w: 130, h: 360, wall: false },
  telescope: { w: 190, h: 560, wall: false },
  easel: { w: 170, h: 300, wall: false },
  stainedglass: { w: 130, h: 200, wall: true },
  shutter: { w: 176, h: 430, wall: false },
  rug: { w: 300, h: 100, wall: false, ground: true },
  footprints: { w: 350, h: 128, wall: false, ground: true },
  floorboard: { w: 150, h: 30, wall: false, ground: true },
};

/** A painting of a whole room is larger than the small pictures. */
export const SCENE_SHAPE: Shape = { w: 208, h: 150, wall: true };

export function shapeOf(o: { kind: ObjectKind; scene?: Scene }): Shape {
  return o.scene ? SCENE_SHAPE : SHAPES[o.kind];
}

const WALL_CENTER_Y = 330;
const SHELF_Y = 470;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function boxFor(o: { kind: ObjectKind; scene?: Scene }, cx: number): Box {
  const s = shapeOf(o);
  if (o.kind === 'wall-shelf') return { x: cx - s.w / 2, y: SHELF_Y, w: s.w, h: s.h };
  if (s.ground) {
    // Footprints and rugs lie across two slots; a floorboard nearer the front. Each stays clear of a trapdoor beside it.
    const x = o.kind === 'footprints' || o.kind === 'rug' || o.kind === 'lying' ? cx + 96 : cx;
    const y = o.kind === 'floorboard' ? FLOOR_Y + 88 : FLOOR_Y + 36;
    return { x: x - s.w / 2, y, w: s.w, h: s.h };
  }
  // A chandelier hangs from the ceiling; its box is all the way it can come down.
  const y = o.kind === 'chandelier' ? 10 : s.wall ? WALL_CENTER_Y - s.h / 2 : FLOOR_Y - s.h;
  // A piano stands across two slots.
  const x = o.kind === 'piano' ? cx + 96 : cx;
  return { x: x - s.w / 2, y, w: s.w, h: s.h };
}

/** Where a surface clue's plaque goes on the object. */
export function plaqueFor(kind: ObjectKind, b: Box): Box {
  if (kind === 'painting') return { x: b.x + b.w - b.w * 0.27, y: b.y + b.h - b.h * 0.33, w: b.w * 0.2, h: b.h * 0.24 };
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

/** Where a searchable object's parts are, in a given box. Shared by room view and close-up. */
export function partBoxes(kind: ObjectKind, box: Box, count: number, variant = 0): Box[] {
  const piece = pieceFor(kind, variant);
  const parts = piece?.parts;
  const b = piece ? fitRect(piece, box) : box;
  if (parts) return Array.from({ length: count }, (_, i) => fracRect(b, parts[Math.min(i, parts.length - 1)] as Frac));
  return Array.from({ length: count }, (_, i) => ({ x: b.x + b.w * 0.6, y: b.y + (b.h / count) * i, w: b.w * 0.35, h: b.h / count - 4 }));
}

/** A dumbwaiter's opening, left of its winch. */
function hatchOf(b: Box): Box {
  return { x: b.x + 14, y: b.y + 14, w: b.w - 84, h: b.h - 28 };
}

/** The little compartment under a gear box's gear train. */
function gearDoor(b: Box): Box {
  return { x: b.x + b.w * 0.14, y: b.y + b.h * 0.68, w: b.w * 0.72, h: b.h * 0.22 };
}

/** Where a container's door is, in a given box. */
export function doorBox(kind: ObjectKind, box: Box, variant = 0): Box {
  if (kind === 'dumbwaiter') return hatchOf(box);
  if (kind === 'gear-box') return gearDoor(box);
  if (kind === 'basin') return bowlOf(box);
  if (kind === 'piano') return pianoLidOf(box);
  if (kind === 'music-box') {
    const c = cylinderOf(box);
    return { x: c.x, y: c.y - c.h * 0.6, w: c.w, h: c.h };
  }
  if (kind === 'flowerpot') return { x: box.x + box.w * 0.2, y: box.y + box.h * 0.5, w: box.w * 0.6, h: box.h * 0.12 };
  if (kind === 'urn') return urnNeck(box);
  if (kind === 'easel') return easelDrawer(box);
  if (kind === 'shutter') return alcoveOf(box);
  if (kind === 'fireplace') return hearthOf(box);
  if (kind === 'chandelier') return crystalsOf(box);
  if (kind === 'drain') return { x: box.x, y: box.y - box.h * 0.5, w: box.w, h: box.h };
  const piece = pieceFor(kind, variant);
  const d = piece?.door;
  const b = piece ? fitRect(piece, box) : box;
  return d ? fracRect(b, d) : { x: b.x + 12, y: b.y + 12, w: b.w - 24, h: b.h - 24 };
}

/** Where a lock fixture sits, in a given box. */
export function lockPoint(kind: ObjectKind, box: Box, variant = 0): { x: number; y: number } {
  if (kind === 'gear-box') return { x: box.x + box.w / 2, y: box.y + box.h * 0.36 };
  if (kind === 'fuse-box') return fuseSlot(box);
  if (kind === 'valve-panel') return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  if (kind === 'piano') {
    const k = keyboardOf(box);
    return { x: k.x + k.w / 2, y: k.y + k.h / 2 };
  }
  if (kind === 'poster') return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
  if (kind === 'music-box') return winderPoint(box);
  if (kind === 'easel') return { x: box.x + box.w / 2, y: box.y + box.h * 0.32 };
  if (kind === 'flowerpot') return { x: box.x + box.w / 2, y: box.y + box.h * 0.6 };
  const piece = pieceFor(kind, variant);
  const l = piece?.lock;
  const b = piece ? fitRect(piece, box) : box;
  return l ? { x: b.x + b.w * l.x, y: b.y + b.h * l.y } : { x: b.x + b.w - 34, y: b.y + b.h / 2 };
}

/** The hiding place behind a tilted painting or sliding furniture. */
export function cubbyBox(kind: ObjectKind, box: Box, variant = 0): Box {
  const piece = pieceFor(kind, variant);
  const b = piece ? fitRect(piece, box) : box;
  if (kind === 'painting') return { x: b.x + b.w * 0.2, y: b.y + b.h * 0.2, w: b.w * 0.6, h: b.h * 0.6 };
  if (kind === 'rug') return { x: b.x + b.w * 0.3, y: b.y + b.h * 0.35, w: b.w * 0.4, h: b.h * 0.5 };
  if (kind === 'floorboard') return { x: b.x + b.w * 0.08, y: b.y, w: b.w * 0.84, h: b.h };
  return { x: b.x + b.w * 0.15, y: b.y + b.h * 0.45, w: b.w * 0.7, h: b.h * 0.45 };
}

/** Where a loose part sticks out. */
export function loosePoint(kind: ObjectKind, box: Box, variant = 0): { x: number; y: number } {
  const piece = pieceFor(kind, variant);
  const b = piece ? fitRect(piece, box) : box;
  return { x: b.x + b.w * 0.88, y: b.y + b.h * 0.3 };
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

/** One region of a piece's art (a drawer front, a door leaf), drawn into `dest`. */
export function ArtRegion({ piece, f, dest }: { piece: Piece; f: Frac; dest: Box }) {
  const [x0, y0, x1, y1] = piece.crop;
  const w = x1 - x0;
  const h = y1 - y0;
  return (
    <svg x={dest.x} y={dest.y} width={dest.w} height={dest.h} viewBox={`${x0 + w * f.x0} ${y0 + h * f.y0} ${w * (f.x1 - f.x0)} ${h * (f.y1 - f.y0)}`} preserveAspectRatio="none">
      <image href={pieceUrl(piece)} x="0" y="0" width={piece.size[0]} height={piece.size[1]} />
    </svg>
  );
}

/** The dark inside of a drawer, cupboard or hiding place: shaded, never a flat black box. */
/** Mixes a #RRGGBB color toward white (amt > 0) or black (amt < 0). */
function shade(hex: string, amt: number): string {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const t = amt > 0 ? 255 : 0;
  const a = Math.abs(amt);
  return `#${c.map((v) => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The inside of something opened, painted in its own material: back boards
 * with grain (or brushed steel), shelves, a floor, and shadow under the top
 * and along the sides. Never a black hole.
 */
export function Cavity({ r, round = false, inside = NICHE }: { r: Box; round?: boolean; inside?: Inside }) {
  const { tone, shelves = 0, metal = false } = inside;
  const line = Math.max(1, r.w * 0.006);
  if (round) {
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    return (
      <g>
        <ellipse cx={cx} cy={cy} rx={r.w / 2} ry={r.h / 2} fill={shade(tone, -0.25)} />
        <ellipse cx={cx} cy={cy + r.h * 0.12} rx={r.w * 0.42} ry={r.h * 0.34} fill={shade(tone, -0.55)} />
        <ellipse cx={cx} cy={cy} rx={r.w / 2} ry={r.h / 2} fill="none" stroke={shade(tone, 0.25)} stroke-width={line * 2} />
      </g>
    );
  }
  const boards = r.w > r.h ? 5 : 3;
  const plank = Math.max(3, r.h * 0.035);
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={shade(tone, -0.18)} />
      {metal ? (
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#g-steel)" opacity="0.35" />
      ) : (
        <>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} filter="url(#g-grain)" opacity="0.6" />
          {Array.from({ length: boards - 1 }, (_, i) => (
            <line key={i} x1={r.x + (r.w * (i + 1)) / boards} y1={r.y} x2={r.x + (r.w * (i + 1)) / boards} y2={r.y + r.h} stroke={shade(tone, -0.45)} stroke-width={line} opacity="0.7" />
          ))}
        </>
      )}
      {Array.from({ length: shelves }, (_, i) => {
        const y = r.y + (r.h * (i + 1)) / (shelves + 1);
        return (
          <g key={`s${i}`}>
            <rect x={r.x} y={y + plank} width={r.w} height={plank * 2.5} fill="#000" opacity="0.22" />
            <rect x={r.x} y={y} width={r.w} height={plank} fill={shade(tone, 0.12)} />
            <rect x={r.x} y={y} width={r.w} height={line} fill={shade(tone, 0.35)} />
          </g>
        );
      })}
      <rect x={r.x} y={r.y + r.h * 0.9} width={r.w} height={r.h * 0.1} fill={shade(tone, 0.06)} />
      <rect x={r.x} y={r.y + r.h * 0.9} width={r.w} height={line} fill={shade(tone, 0.3)} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#g-in-top)" />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#g-in-side)" />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke={shade(tone, -0.55)} stroke-width={line * 1.5} />
    </g>
  );
}

/** Through the open exit door: daylight. */
function Daylight({ r }: { r: Box }) {
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#g-daylight)" />
      <path d={`M${r.x} ${r.y + r.h * 0.72} q${r.w * 0.3} ${-r.h * 0.08} ${r.w * 0.55} ${-r.h * 0.02} t${r.w * 0.45} ${-r.h * 0.03} V${r.y + r.h} H${r.x} Z`} fill="#8FA56A" />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="none" stroke="#3A2810" stroke-width="3" />
    </g>
  );
}

export type FixtureLook = 'dials' | 'clockface' | 'wheels' | 'colorwheels' | 'arrows' | 'keyhole' | 'padlock' | 'screws' | 'nails' | 'socket' | 'ladder' | 'gears' | 'fuse' | 'valves' | 'lens' | 'keypad' | 'piano' | 'winder' | 'water';

export interface ArtProps {
  kind: ObjectKind;
  box: Box;
  open: boolean;
  lock: FixtureLook | null;
  /** Keyholes and padlocks: the engraved shape. */
  emblem?: Emblem;
  /** Keypads: color, picture or clock marks above the buttons. */
  marks?: KeypadMark[];
  /** Searchable objects: which parts (drawers, shelves, the vase) are searched. */
  searched?: boolean[];
  /** Exit door: its real locks, so the room view matches the close-up. */
  fixtures?: { look: FixtureLook; open: boolean; emblem?: Emblem; marks?: KeypadMark[] }[];
  /** Which art variant to use, so both views agree. */
  variant?: number;
  /** Paintings: the picture they show. */
  motif?: Motif;
  /** Paintings hang askew; furniture has drag marks. */
  tilt?: boolean;
  scuff?: boolean;
  /** The painting has been lifted or the furniture slid aside. */
  moved?: boolean;
  /** A loose handle is still sticking out. */
  loose?: boolean;
  /** Clocks: the time they stopped at. */
  time?: { hour: number; minute: number };
  /** Clocks: a moving second hand, or cracked glass. */
  clockStyle?: 'ticking' | 'cracked';
  /** Paintings of a room: the canvas is left plain, the room is drawn over it. */
  scene?: boolean;
  /** The bottom of a dumbwaiter's shaft: with its car still down here, or empty. */
  shaft?: 'car' | 'empty';
  /** Footprints: the way they go. */
  trail?: Dir[];
  /** Gear boxes: each peg, the gear that goes on it, and whether it is on. */
  gears?: { name: string; fitted: boolean }[];
  /** Valve boards: the valves in the pipe's order, and whether the pipe is boxed in. */
  valves?: Valve[];
  boxed?: boolean;
  /** Portraits: where the eyes look. Pianos: the clean keys. Book rows: the volumes. */
  gaze?: 'L' | 'R';
  clean?: number[];
  books?: { n: number; out: boolean; color?: PropColor }[];
  /** Flags, left to right. Paintings: the frame's color. Clocks: the one hand left. */
  flags?: PropColor[];
  tint?: PropColor;
  /** What stands or lies there by itself. */
  rest?: ItemDef['kind'];
  hand?: 'hour' | 'minute';
  /** Scribbled posters: the numbers under the scribbles, and whether the red lens has shown them. */
  ink?: { digits: string; shown: boolean };
  /** Music boxes: the tune pinned on the cylinder, if any. */
  pins?: number[];
  /** Wilted plants: how many stems, and the flowers once watered. */
  stems?: number;
  bloom?: PropColor[];
  /** Set pieces: the house at work, from the flags she has set. */
  house?: { running?: boolean; bare?: boolean; lit?: boolean; steam?: boolean; drawing?: Drawing; full?: boolean; ledge?: boolean; fire?: 'burning' | 'out'; glow?: boolean; drawn?: boolean; cord?: boolean; shade?: boolean; gloom?: boolean; oiled?: boolean; down?: boolean; night?: boolean; swing?: boolean; time?: { hour: number; minute: number }; eye?: boolean; paints?: boolean; brush?: boolean; fills?: (Paint | null)[]; hung?: boolean; up?: boolean };
  /** What has only just happened, so it moves into place instead of appearing. */
  fresh?: { open?: boolean; moved?: boolean; parts?: boolean[] };
}

/**
 * Wraps a just-opened part in a movement: it starts where it was (a door
 * leaf closed, a lid down, a drawer in) and moves to where it is drawn.
 * `from` is the CSS transform it starts from; `origin` its pivot.
 */
function Move({ on, kind, from, origin, children }: { on?: boolean; kind: 'swing' | 'slide'; from: string; origin?: string; children: preact.ComponentChildren }) {
  if (!on) return <>{children}</>;
  return (
    <g class={`anim-${kind}`} style={{ '--from': from, transformOrigin: origin ?? '0 0' } as Record<string, string>}>
      {children}
    </g>
  );
}

const markColors = (marks?: KeypadMark[]) => (marks ?? []).flatMap((m) => (m && 'color' in m ? [m.color] : []));

function lockArt(look: FixtureLook | null, x: number, y: number, s: number, emblem?: Emblem, marks?: KeypadMark[]) {
  if (look === 'dials') return <DialLock x={x} y={y} s={s * 1.2} n={marks?.length} colors={markColors(marks)} />;
  if (look === 'clockface') return <ClockLock x={x} y={y} s={s * 1.2} />;
  if (look === 'arrows') return <ArrowLock x={x} y={y} s={s * 1.2} />;
  if (look === 'colorwheels') return <ColorWheelLock x={x} y={y} s={s * 1.2} marks={marks ?? []} />;
  if (look === 'wheels') return <WheelLock x={x} y={y} s={s * 1.2} n={marks?.length ?? 3} rings={markColors(marks)} />;
  if (look === 'keyhole') return <Keyhole x={x} y={y} s={s} emblem={emblem} />;
  if (look === 'padlock') return <Padlock x={x} y={y} s={s} emblem={emblem} />;
  if (look === 'socket') return <Socket x={x} y={y} s={s} />;
  if (look === 'keypad') return <KeypadLock x={x} y={y} s={s * 1.2} />;
  return null;
}

/**
 * Drag marks: pale scratches gouged into the floor boards, sweeping out from
 * under the furniture to the side it slides to. Drawn at the piece's own
 * feet, so they show in the close-up as well as the room.
 */
function Scuffs({ b }: { b: Box }) {
  const y = b.y + b.h;
  const w = Math.max(3, b.w * 0.016);
  const arcs = [0, 1, 2, 3].map((i) => {
    const x0 = b.x + b.w * (0.12 + i * 0.08);
    const y0 = y + w * (1.5 + i * 2.2);
    return `M${x0} ${y0} q${b.w * 0.55} ${w * 2.5} ${b.w * (1.15 - i * 0.12)} ${-w * 0.5}`;
  });
  return (
    <g aria-hidden="true" fill="none" stroke-linecap="round">
      {arcs.map((d) => <path key={`s${d}`} d={d} stroke="#2B1A0E" stroke-width={w * 1.6} opacity="0.35" transform={`translate(0 ${w * 0.6})`} />)}
      {arcs.map((d) => <path key={d} d={d} stroke="#F1DDB4" stroke-width={w} opacity="0.85" />)}
    </g>
  );
}

/**
 * A working clock: it keeps the real time of day, second hand and all, so it
 * reads the same in every view and is just a clock, not a planted answer.
 */
function LiveHands({ b }: { b: Box }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const r = b.w / 2 - 8;
  const a = ((now.getSeconds() * 6 - 90) * Math.PI) / 180;
  return (
    <g>
      <ClockHands b={b} time={{ hour: now.getHours(), minute: now.getMinutes() }} />
    <g stroke="#A63A24" stroke-linecap="round">
      <line x1={cx - Math.cos(a) * r * 0.15} y1={cy - Math.sin(a) * r * 0.15} x2={cx + Math.cos(a) * r * 0.82} y2={cy + Math.sin(a) * r * 0.82} stroke-width={Math.max(2, r * 0.05)} />
      <circle cx={cx} cy={cy} r={r * 0.06} fill="#A63A24" />
    </g>
    </g>
  );
}

function PieceArt(props: ArtProps & { piece: Piece }) {
  const { piece, kind, box, open, lock, searched, fixtures, variant = 0, moved, scuff, loose, emblem, marks, fresh } = props;
  const wall = SHAPES[kind].wall;
  const b = fitRect(piece, box);
  const s = Math.max(0.6, Math.min(1.6, b.h / 220));
  const lp = lockPoint(kind, box, variant);
  // Furniture slid aside sits to the right of where it stood, showing what it hid.
  const shift = moved && !wall ? b.w * 0.55 : 0;
  const parts = piece.parts ?? [];
  return (
    <g>
      {scuff && <Scuffs b={b} />}
      {moved && !wall && <Cavity r={cubbyBox(kind, box, variant)} />}
      <g transform={`translate(${shift} 0)`}>
      <Move on={fresh?.moved && shift > 0} kind="slide" from={`translateX(${-shift}px)`}>
        {!wall && <ellipse cx={b.x + b.w / 2} cy={b.y + b.h + 4} rx={b.w * 0.5} ry={Math.max(6, b.w * 0.06)} fill={LAB.dark} opacity="0.18" />}
        <PieceImage piece={piece} r={b} />
        {/* Searched drawers are pulled out and shelves' books pulled forward, drawn from the art itself. */}
        {searched?.map((done, i) => {
          if (!done) return null;
          const f = parts.at(Math.min(i, parts.length - 1));
          const r = partBoxes(kind, box, searched.length, variant).at(i) as Box;
          if (kind === 'plant' || !f) return <Cavity key={i} r={r} round inside={insideOf(piece)} />;
          if (kind === 'specimen-tank') return <Cavity key={i} r={r} inside={{ tone: '#4A4542', metal: true }} />;
          // A bookcase's shelves are already open: looking along them changes nothing. Only its drawer pulls out.
          const shelf = kind === 'bookshelf' && i < searched.length - 1;
          if (shelf) return null;
          const drawer = kind === 'desk' || kind === 'workbench' || kind === 'bookshelf';
          const out = drawer ? 0.42 : 0.12;
          const grow = drawer ? 0.1 : 0.04;
          return (
            <g key={i}>
              <Cavity r={r} inside={{ tone: insideOf(piece).tone }} />
              <Move on={fresh?.parts?.[i]} kind="slide" from={`translateY(${-r.h * out}px)`}>
                <ArtRegion piece={piece} f={f} dest={{ x: r.x - r.w * grow, y: r.y + r.h * out, w: r.w * (1 + 2 * grow), h: r.h * (1 + grow) }} />
              </Move>
            </g>
          );
        })}
        {/* Opened containers: doors swing out to the sides, lids lift; drawn from the art's own doors. */}
        {open &&
          kind !== 'exit-door' &&
          piece.door &&
          (() => {
            const d = doorBox(kind, box, variant);
            const f = piece.door;
            const lid = d.w / d.h > 1.3;
            if (lid) {
              return (
                <g>
                  <Cavity r={d} round={kind === 'crate'} inside={insideOf(piece)} />
                  <Move on={fresh?.open} kind="slide" from={`translateY(${d.h * 1.1}px)`}>
                    <g transform={`rotate(-14 ${d.x} ${d.y})`}>
                      <ArtRegion piece={piece} f={f} dest={{ x: d.x, y: d.y - d.h * 1.1, w: d.w, h: d.h }} />
                    </g>
                  </Move>
                </g>
              );
            }
            const mid = (f.x0 + f.x1) / 2;
            const leaf = d.w * 0.2;
            return (
              <g>
                <Cavity r={d} inside={insideOf(piece)} />
                {/* Each leaf swings out on its hinge, from closed across the front. */}
                <Move on={fresh?.open} kind="swing" from={`scaleX(${-(d.w / 2) / leaf})`} origin={`${d.x}px 0`}>
                  <ArtRegion piece={piece} f={{ ...f, x1: mid }} dest={{ x: d.x - leaf, y: d.y - 4, w: leaf, h: d.h + 8 }} />
                  <rect x={d.x - leaf} y={d.y - 4} width={leaf} height={d.h + 8} fill="#000" opacity="0.18" />
                </Move>
                <Move on={fresh?.open} kind="swing" from={`scaleX(${-(d.w / 2) / leaf})`} origin={`${d.x + d.w}px 0`}>
                  <ArtRegion piece={piece} f={{ ...f, x0: mid }} dest={{ x: d.x + d.w, y: d.y - 4, w: leaf, h: d.h + 8 }} />
                  <rect x={d.x + d.w} y={d.y - 4} width={leaf} height={d.h + 8} fill="#000" opacity="0.18" />
                </Move>
              </g>
            );
          })()}
        {open && kind === 'exit-door' && (
          <Move on={fresh?.open} kind="swing" from="scaleX(0)" origin={`${b.x + b.w * 0.12}px 0`}>
            <Daylight r={{ x: b.x + b.w * 0.12, y: b.y + b.h * 0.06, w: b.w * 0.76, h: b.h * 0.92 }} />
          </Move>
        )}
        {!open && lock !== null && lock !== 'screws' && lock !== 'nails' && lockArt(lock, lp.x, lp.y, s, emblem, marks)}
        {!open && lock === 'screws' && (() => { const d = doorBox(kind, box, variant); return <Screws x={d.x} y={d.y} w={d.w} h={d.h} s={s} />; })()}
        {!open && lock === 'nails' && [0.25, 0.5, 0.75].map((f) => <circle key={f} cx={b.x + b.w * f} cy={b.y + b.h * 0.08} r={4 * s} fill="url(#g-steel)" stroke="#3E4648" stroke-width="1" />)}
        {!open &&
          kind === 'exit-door' &&
          (fixtures ?? []).map((fx, i) => {
            const x = b.x + b.w * (i % 2 ? 0.66 : 0.38);
            const y = b.y + b.h * (0.3 + Math.floor(i / 2) * 0.26);
            return (
              <g key={i}>
                {lockArt(fx.look, x, y, s * 0.75, fx.emblem, fx.marks)}
                {fx.open && <rect x={x - 14} y={y + 26 * s} width="28" height="8" rx="3" fill="#E8F0D8" stroke="#3B5A2A" stroke-width="2" />}
              </g>
            );
          })}
        {loose && (() => { const p = loosePoint(kind, box, variant); return <HandleArt x={p.x} y={p.y} s={s * 1.1} angle={28} />; })()}
      </Move>
      </g>
    </g>
  );
}

function ClockHands({ b, time, only }: { b: Box; time: { hour: number; minute: number }; only?: 'hour' | 'minute' }) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const r = b.w / 2;
  const ma = ((time.minute / 60) * 360 - 90) * (Math.PI / 180);
  // Alone, the hour hand points straight at its hour.
  const ha = (((time.hour % 12) / 12) * 360 + (only ? 0 : (time.minute / 60) * 30) - 90) * (Math.PI / 180);
  return (
    <g stroke="#2B2118" stroke-linecap="round">
      {only !== 'minute' && <line x1={cx} y1={cy} x2={cx + Math.cos(ha) * r * 0.5} y2={cy + Math.sin(ha) * r * 0.5} stroke-width={r * 0.12} />}
      {only !== 'hour' && <line x1={cx} y1={cy} x2={cx + Math.cos(ma) * r * 0.78} y2={cy + Math.sin(ma) * r * 0.78} stroke-width={r * 0.06} />}
      <circle cx={cx} cy={cy} r={r * 0.07} fill="#2B2118" />
    </g>
  );
}

/** Paintings, notices and the clock: drawn here, in warm painted tones. */
/** Cracks across a clock's glass, from a point near the rim. */
function Cracks({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const x = cx + r * 0.35;
  const y = cy - r * 0.45;
  const paths = [
    `M${x} ${y} l${-r * 0.3} ${r * 0.28} l${-r * 0.12} ${r * 0.4} l${-r * 0.28} ${r * 0.2}`,
    `M${x} ${y} l${r * 0.08} ${r * 0.42} l${r * 0.22} ${r * 0.2}`,
    `M${x} ${y} l${-r * 0.45} ${-r * 0.06} l${-r * 0.2} ${-r * 0.16}`,
    `M${x - r * 0.3} ${y + r * 0.28} l${-r * 0.32} ${-r * 0.04}`,
  ];
  // Dark lines with a pale edge read as cracks in glass on the cream face.
  return (
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx={cx} cy={cy} r={r} fill="#9FB4B8" opacity="0.18" />
      {paths.map((d) => <path key={d} d={d} stroke="#3A3530" stroke-width={Math.max(1.5, r * 0.05)} opacity="0.85" />)}
      {paths.map((d) => <path key={`h${d}`} d={d} stroke="#FFFFFF" stroke-width={Math.max(0.6, r * 0.018)} transform={`translate(${r * 0.025} ${-r * 0.025})`} />)}
      <circle cx={x} cy={y} r={r * 0.07} fill="#3A3530" opacity="0.85" />
    </g>
  );
}

/**
 * A dumbwaiter: a small opening in the wall with a wooden surround. Upstairs
 * it has little doors and a winch beside it (a bare spindle until a handle is
 * fitted); wound up, the doors stand open on the car. At the bottom of the
 * shaft an iron grille keeps hands out, and the car can be seen through it.
 */
function Dumbwaiter({ b, open, shaft, lock, fresh }: { b: Box; open: boolean; shaft?: 'car' | 'empty'; lock: FixtureLook | null; fresh?: boolean }) {
  const h = hatchOf(b);
  const s = b.w / 170;
  const car = { x: h.x + 6 * s, y: h.y + h.h * 0.3, w: h.w - 12 * s, h: h.h * 0.7 - 4 * s };
  return (
    <g>
      <rect x={b.x + 3} y={b.y + 4} width={b.w - 56} height={b.h} fill="#000" opacity="0.15" />
      <rect x={b.x} y={b.y} width={b.w - 56} height={b.h} rx={4 * s} fill="#6B4426" stroke="#3A2810" stroke-width={3 * s} />
      <rect x={b.x} y={b.y} width={b.w - 56} height={b.h} rx={4 * s} filter="url(#g-grain)" opacity="0.5" />
      {shaft ? (
        <g>
          <Cavity r={h} inside={{ tone: '#3A332E' }} />
          {/* Ropes run up into the dark. */}
          {[0.3, 0.7].map((f) => <line key={f} x1={h.x + h.w * f} y1={h.y} x2={h.x + h.w * f} y2={shaft === 'car' ? car.y : h.y + h.h} stroke="#B9A57A" stroke-width={2.5 * s} />)}
          {shaft === 'car' && (
            <g>
              <rect x={car.x} y={car.y} width={car.w} height={car.h} fill="#8A5E38" stroke="#43291A" stroke-width={2 * s} />
              <rect x={car.x + car.w * 0.08} y={car.y + car.h * 0.12} width={car.w * 0.84} height={car.h * 0.76} fill="#4E3420" />
              {/* Something brass glints inside the car. */}
              <g transform={`translate(${car.x + car.w / 2} ${car.y + car.h * 0.68}) scale(${s * 0.7})`}>
                <path d="M-14 0 H20" stroke="#4A3410" stroke-width="7" stroke-linecap="round" />
                <path d="M-14 0 H20" stroke="url(#g-brass)" stroke-width="4" stroke-linecap="round" />
                <circle cx="-22" cy="0" r="9" fill="url(#g-brass)" stroke="#4A3410" stroke-width="2" />
                <path d="M12 2 v7 h4 v-7" stroke="#4A3410" stroke-width="2.5" fill="url(#g-brass)" />
              </g>
            </g>
          )}
          {/* The grille. */}
          {Array.from({ length: 7 }, (_, i) => (
            <line key={i} x1={h.x + (h.w * (i + 0.5)) / 7} y1={h.y} x2={h.x + (h.w * (i + 0.5)) / 7} y2={h.y + h.h} stroke="#2B3133" stroke-width={5 * s} />
          ))}
          <rect x={h.x} y={h.y + h.h * 0.45} width={h.w} height={6 * s} fill="#2B3133" />
        </g>
      ) : open ? (
        <g>
          <Cavity r={h} inside={{ tone: '#5C3A22' }} />
          <rect x={car.x} y={h.y + h.h - 8 * s} width={car.w} height={8 * s} fill="#8A5E38" />
          <Move on={fresh} kind="swing" from="scaleX(-2.27)" origin={`${h.x}px 0`}>
            <rect x={h.x - h.w * 0.22} y={h.y} width={h.w * 0.22} height={h.h} fill="#7A4E2C" stroke="#3A2810" stroke-width={2 * s} />
          </Move>
          <Move on={fresh} kind="swing" from="scaleX(-2.27)" origin={`${h.x + h.w}px 0`}>
            <rect x={h.x + h.w} y={h.y} width={h.w * 0.22} height={h.h} fill="#7A4E2C" stroke="#3A2810" stroke-width={2 * s} />
          </Move>
        </g>
      ) : (
        <g>
          <rect x={h.x} y={h.y} width={h.w / 2} height={h.h} fill="#7A4E2C" stroke="#3A2810" stroke-width={2 * s} />
          <rect x={h.x + h.w / 2} y={h.y} width={h.w / 2} height={h.h} fill="#7A4E2C" stroke="#3A2810" stroke-width={2 * s} />
          <rect x={h.x + 8 * s} y={h.y + 8 * s} width={h.w / 2 - 16 * s} height={h.h - 16 * s} fill="none" stroke="#5A3A20" stroke-width={2 * s} />
          <rect x={h.x + h.w / 2 + 8 * s} y={h.y + 8 * s} width={h.w / 2 - 16 * s} height={h.h - 16 * s} fill="none" stroke="#5A3A20" stroke-width={2 * s} />
          <circle cx={h.x + h.w / 2 - 8 * s} cy={h.y + h.h / 2} r={4 * s} fill="url(#g-brass)" />
          <circle cx={h.x + h.w / 2 + 8 * s} cy={h.y + h.h / 2} r={4 * s} fill="url(#g-brass)" />
        </g>
      )}
      {!shaft && (
        <g>
          {/* The winch: a drum on the wall with the rope wound round it. */}
          <line x1={b.x + b.w - 34} y1={b.y - 10 * s} x2={b.x + b.w - 34} y2={b.y + b.h + 10 * s} stroke="#B9A57A" stroke-width={2.5 * s} />
          <circle cx={b.x + b.w - 34} cy={b.y + b.h / 2} r={24 * s} fill="url(#g-steel)" stroke={'#2B3133'} stroke-width={2.5 * s} />
          <circle cx={b.x + b.w - 34} cy={b.y + b.h / 2} r={15 * s} fill="#C9B88E" stroke="#8A7D5E" stroke-width={2 * s} />
          {lock === 'socket' && !open ? <Socket x={b.x + b.w - 34} y={b.y + b.h / 2} s={s * 1.2} /> : <HandleArt x={b.x + b.w - 34} y={b.y + b.h / 2} s={s * 1.3} angle={-40} />}
        </g>
      )}
    </g>
  );
}

/** How big a gear is, from its name. */
export function gearRadius(name: string, w: number): number {
  return w * (name.includes('large') ? 0.17 : name.includes('small') ? 0.1 : 0.135);
}

/** Where a gear box's pegs are, left to right between the driving wheel and the last one. */
export function gearPegs(b: Box, n: number): { x: number; y: number }[] {
  return Array.from({ length: n }, (_, i) => ({ x: b.x + b.w * (0.3 + (0.4 * (i + 0.5)) / n), y: b.y + b.h * (i % 2 ? 0.3 : 0.42) }));
}

/**
 * A wooden case on the wall: a brass plate with a gear train, a crank wheel on
 * the left and a wheel on the right that works the latch of a little drawer
 * below. Pegs between them stand empty until gears are fitted.
 */
function GearBox({ b, open, gears = [], fresh }: { b: Box; open: boolean; gears?: { name: string; fitted: boolean }[]; fresh?: boolean }) {
  const plate = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.08, w: b.w * 0.84, h: b.h * 0.54 };
  const d = gearDoor(b);
  const pegs = gearPegs(b, gears.length);
  const turning = gears.length > 0 && gears.every((g) => g.fitted);
  return (
    <g>
      <rect x={b.x + 4} y={b.y + 5} width={b.w} height={b.h} rx="6" fill="#000" opacity="0.18" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="#6B4426" stroke="#3A2414" stroke-width="3" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="6" fill="url(#g-grain)" opacity="0.35" />
      <rect x={plate.x} y={plate.y} width={plate.w} height={plate.h} rx="4" fill="url(#g-brass-dark)" stroke="#4A3410" stroke-width="2" />
      <g class={turning ? 'gear-turn' : undefined} style={{ transformOrigin: `${b.x + b.w * 0.17}px ${b.y + b.h * 0.36}px` }}>
        <GearShape x={b.x + b.w * 0.17} y={b.y + b.h * 0.36} r={b.w * 0.13} teeth={10} />
      </g>
      <circle cx={b.x + b.w * 0.17} cy={b.y + b.h * 0.36} r={b.w * 0.035} fill="#3A2414" />
      <g class={turning ? 'gear-turn-back' : undefined} style={{ transformOrigin: `${b.x + b.w * 0.84}px ${b.y + b.h * 0.36}px` }}>
        <GearShape x={b.x + b.w * 0.84} y={b.y + b.h * 0.36} r={b.w * 0.11} teeth={9} />
      </g>
      {pegs.map((p, i) => {
        const g = gears[i];
        return (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r={b.w * 0.025} fill="url(#g-steel)" stroke="#3E4648" stroke-width="1" />
            {g?.fitted && <GearShape x={p.x} y={p.y} r={gearRadius(g.name, b.w)} teeth={g.name.includes('large') ? 12 : g.name.includes('small') ? 7 : 9} angle={i * 9} />}
          </g>
        );
      })}
      {open ? (
        <g>
          <Cavity r={d} inside={{ tone: '#4E3420' }} />
          <Move on={fresh} kind="swing" from="scaleY(-1)" origin={`0 ${d.y + d.h}px`}>
            <rect x={d.x} y={d.y + d.h} width={d.w} height={d.h * 0.8} fill="#7A5230" stroke="#3A2414" stroke-width="2" />
          </Move>
        </g>
      ) : (
        <g>
          <rect x={d.x} y={d.y} width={d.w} height={d.h} rx="3" fill="#7A5230" stroke="#3A2414" stroke-width="2" />
          <circle cx={d.x + d.w / 2} cy={d.y + d.h / 2} r={b.w * 0.03} fill="url(#g-brass)" stroke="#4A3410" />
        </g>
      )}
    </g>
  );
}

/**
 * A rug on the floor in front, seen at a slant: a border, a field with a
 * diamond, fringes. Hiding something, one front corner is turned up. Lifted,
 * it is rolled back and the boards show a dark gap.
 */
function Rug({ b, variant = 0, tilt, moved, fresh }: { b: Box; variant?: number; tilt?: boolean; moved?: boolean; fresh?: boolean }) {
  const colors = [
    { field: '#7A2E2A', border: '#C49A52', motif: '#E2C58A' },
    { field: '#2E4A6B', border: '#B88A4A', motif: '#D9C49A' },
    { field: '#4E5A2E', border: '#A0623A', motif: '#E0C890' },
  ][variant % 3] as { field: string; border: string; motif: string };
  const inset = b.w * 0.08;
  const quad = (x0: number, y0: number, x1: number, y1: number) => {
    // A rectangle on the floor, in the rug's own 0..1 coordinates, drawn in perspective.
    const at = (u: number, v: number) => `${b.x + inset * (1 - v) + (b.w - 2 * inset * (1 - v)) * u} ${b.y + b.h * v}`;
    return `M${at(x0, y0)} L${at(x1, y0)} L${at(x1, y1)} L${at(x0, y1)} Z`;
  };
  if (moved) {
    return (
      <g>
        <Cavity r={cubbyBox('rug', b)} inside={{ tone: '#3A2818' }} />
        <Move on={fresh} kind="slide" from={`translateY(${b.h * 0.6}px)`}>
          <rect x={b.x + inset * 0.6} y={b.y - b.h * 0.22} width={b.w - inset * 1.2} height={b.h * 0.3} rx={b.h * 0.15} fill={colors.field} stroke="#2B1A0E" stroke-width="2" />
          <rect x={b.x + inset * 0.6} y={b.y - b.h * 0.22} width={b.w - inset * 1.2} height={b.h * 0.1} rx={b.h * 0.05} fill={colors.border} opacity="0.8" />
        </Move>
      </g>
    );
  }
  const cx = 0.5;
  return (
    <g>
      <path d={quad(0, 0, 1, 1)} fill="#000" opacity="0.18" transform="translate(0 4)" />
      <path d={quad(0, 0, 1, 1)} fill={colors.border} stroke="#3A2414" stroke-width="2" />
      <path d={quad(0.06, 0.14, 0.94, 0.86)} fill={colors.field} />
      <path d={`M${b.x + b.w * cx} ${b.y + b.h * 0.24} L${b.x + b.w * 0.62} ${b.y + b.h * 0.5} L${b.x + b.w * cx} ${b.y + b.h * 0.76} L${b.x + b.w * 0.38} ${b.y + b.h * 0.5} Z`} fill="none" stroke={colors.motif} stroke-width="4" />
      <circle cx={b.x + b.w * cx} cy={b.y + b.h * 0.5} r={b.h * 0.07} fill={colors.motif} />
      {[0.22, 0.78].map((u) => (
        <path key={u} d={`M${b.x + b.w * u - 10} ${b.y + b.h * 0.5} l10 -${b.h * 0.12} l10 ${b.h * 0.12} l-10 ${b.h * 0.12} z`} fill={colors.motif} opacity="0.7" />
      ))}
      {/* Fringes along the front edge. */}
      {Array.from({ length: 14 }, (_, i) => {
        const x = b.x + b.w * (0.04 + (0.92 * i) / 13);
        return <line key={i} x1={x} y1={b.y + b.h} x2={x + 1} y2={b.y + b.h + 9} stroke={colors.border} stroke-width="2.5" />;
      })}
      {/* A front corner turned up, showing the rug's pale back. */}
      {tilt && (
        <g>
          <path d={`M${b.x + b.w * 0.8} ${b.y + b.h} L${b.x + b.w} ${b.y + b.h} L${b.x + b.w * 0.985} ${b.y + b.h * 0.62} Z`} fill="#5B4632" />
          <path d={`M${b.x + b.w * 0.8} ${b.y + b.h} L${b.x + b.w * 0.985} ${b.y + b.h * 0.62} L${b.x + b.w * 0.86} ${b.y + b.h * 0.5} Z`} fill="#D9C7A4" stroke="#8A7656" stroke-width="1.5" />
        </g>
      )}
    </g>
  );
}

/** Where each print of a trail goes, fitted into the box: steps along each leg, alternating left and right foot. */
export function trailPrints(b: Box, trail: Dir[]): { x: number; y: number; angle: number }[] {
  const step: Record<Dir, [number, number]> = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
  // Walk it in abstract units first: a leg across is longer than one going back, as the floor is seen at a slant.
  const pts: [number, number][] = [[0, 0]];
  for (const d of trail) {
    const [dx, dy] = step[d];
    const last = pts.at(-1) as [number, number];
    pts.push([last[0] + dx * 1, last[1] + dy * 1]);
  }
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(1, Math.max(...xs) - minX);
  const spanY = Math.max(1, Math.max(...ys) - minY);
  const map = (p: [number, number]) => ({ x: b.x + b.w * (0.1 + (0.8 * (p[0] - minX)) / spanX), y: b.y + b.h * (0.15 + (0.7 * (p[1] - minY)) / spanY) });
  const out: { x: number; y: number; angle: number }[] = [];
  let foot = 0;
  trail.forEach((_d, i) => {
    const a = map(pts[i] as [number, number]);
    const z = map(pts[i + 1] as [number, number]);
    const len = Math.hypot(z.x - a.x, z.y - a.y);
    const n = Math.max(2, Math.round(len / 44));
    const ux = (z.x - a.x) / len;
    const uy = (z.y - a.y) / len;
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const side = foot++ % 2 ? 1 : -1;
      out.push({ x: a.x + (z.x - a.x) * t - uy * side * 9, y: a.y + (z.y - a.y) * t + ux * side * 6, angle: (Math.atan2(uy, ux) * 180) / Math.PI });
    }
  });
  return out;
}

/**
 * Shoe prints in a pale film of dust, toes pointing the way the walker went.
 * The first print is a scuffed half-step where they came in. Faint from across
 * the room; plain up close.
 */
function Footprints({ b, trail = [] }: { b: Box; trail?: Dir[] }) {
  const prints = trailPrints(b, trail);
  // Dust lies in soft drifts, not a neat oval.
  const drifts = [
    [0.3, 0.45, 0.32, 0.5],
    [0.62, 0.55, 0.36, 0.48],
    [0.48, 0.3, 0.3, 0.3],
    [0.8, 0.35, 0.2, 0.35],
    [0.15, 0.7, 0.18, 0.3],
  ];
  return (
    <g>
      {drifts.map(([cx = 0, cy = 0, rx = 0, ry = 0], i) => (
        <ellipse key={i} cx={b.x + b.w * cx} cy={b.y + b.h * cy} rx={b.w * rx} ry={b.h * ry} fill="#CFC6B4" opacity="0.16" />
      ))}
      {prints.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${p.angle}) scale(1 0.6)`} opacity={i === 0 ? 0.35 : 0.62}>
          {/* The sole forward, a gap, the heel behind: the toe shows the way. */}
          <path d="M-2 -6 C6 -8 15 -6 16 0 C15 6 6 8 -2 6 C-5 3 -5 -3 -2 -6 Z" fill="#3A2C1E" />
          <ellipse cx="-11" cy="0" rx="4.6" ry="5" fill="#3A2C1E" />
        </g>
      ))}
    </g>
  );
}

/** One board of the floor, a shade different from its neighbours. Pried up, it leans aside over a dark gap. */
function Floorboard({ b, moved, fresh }: { b: Box; moved?: boolean; fresh?: boolean }) {
  if (moved) {
    return (
      <g>
        <Cavity r={cubbyBox('floorboard', b)} inside={{ tone: '#2B1A0E' }} />
        <Move on={fresh} kind="slide" from={`translateY(${b.h * 1.6}px)`}>
          <g transform={`rotate(-6 ${b.x} ${b.y})`}>
            <rect x={b.x + b.w * 0.05} y={b.y - b.h * 1.6} width={b.w * 0.9} height={b.h} fill="#8A6238" stroke="#4E3420" stroke-width="2" />
          </g>
        </Move>
      </g>
    );
  }
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#000" opacity="0.06" />
      <line x1={b.x} y1={b.y} x2={b.x + b.w} y2={b.y} stroke="#3A2414" stroke-width="2" opacity="0.55" />
      <line x1={b.x} y1={b.y + b.h} x2={b.x + b.w} y2={b.y + b.h} stroke="#3A2414" stroke-width="2" opacity="0.55" />
      <line x1={b.x + b.w * 0.92} y1={b.y} x2={b.x + b.w * 0.92} y2={b.y + b.h} stroke="#3A2414" stroke-width="1.5" opacity="0.4" />
      <circle cx={b.x + b.w * 0.04} cy={b.y + b.h / 2} r="2.2" fill="#3E4648" opacity="0.6" />
    </g>
  );
}

function FlatArt(props: ArtProps) {
  const { kind, box: b, motif, tilt, moved, time, clockStyle, scene } = props;
  if (kind === 'fuse-box') return <FuseBoxArt b={b} on={props.open} fresh={props.fresh?.open} />;
  if (kind === 'valve-panel') return <ValveBoardArt b={b} valves={props.valves ?? []} boxed={props.boxed} turned={(props.valves ?? []).map(() => props.open)} />;
  if (kind === 'portrait') return <PortraitArt b={b} gaze={props.gaze} variant={props.variant} />;
  if (kind === 'piano') return <PianoArt b={b} clean={props.clean} open={props.open} fresh={props.fresh?.open} />;
  if (kind === 'book-row') return <BookRowArt b={b} books={props.books} />;
  if (kind === 'sink') return <SinkArt b={b} running={!!props.house?.running} bare={!!props.house?.bare} />;
  if (kind === 'cookstove') return <StoveArt b={b} lit={!!props.house?.lit} />;
  if (kind === 'mirror') return <MirrorArt b={b} steam={!!props.house?.steam} drawing={props.house?.drawing} />;
  if (kind === 'urn') return <UrnArt b={b} full={!!props.house?.full} />;
  if (kind === 'chimney') return <ChimneyArt b={b} ledge={!!props.house?.ledge} />;
  if (kind === 'fireplace') return <FireplaceArt b={b} fire={props.house?.fire} glow={props.house?.glow} />;
  if (kind === 'window') return <WindowArt b={b} drawn={!!props.house?.drawn} cord={!!props.house?.cord} night={!!props.house?.night} />;
  if (kind === 'lamp') return <LampArt b={b} lit={!!props.house?.lit} shade={!!props.house?.shade} gloom={!!props.house?.gloom} drawing={props.house?.drawing} />;
  if (kind === 'drain') return <DrainArt b={b} full={!!props.house?.full} />;
  if (kind === 'winch') return <WinchArt b={b} oiled={!!props.house?.oiled} down={!!props.house?.down} />;
  if (kind === 'mousehole') return <MouseHoleArt b={b} />;
  if (kind === 'floorkey') return <FloorKeyArt b={b} />;
  if (kind === 'tallclock') return <TallClockArt b={b} swing={!!props.house?.swing} time={props.house?.time} night={!!props.house?.night} />;
  if (kind === 'telescope') return <TelescopeArt b={b} eye={!!props.house?.eye} night={!!props.house?.night} stars={props.house?.steam ? props.house.drawing : undefined} />;
  if (kind === 'easel') return <EaselArt b={b} fills={props.house?.fills ?? []} paints={!!props.house?.paints} brush={!!props.house?.brush} open={props.open} />;
  if (kind === 'stainedglass') return <StainedGlassArt b={b} colors={(props.house?.fills ?? []) as Paint[]} night={!!props.house?.night} />;
  if (kind === 'shutter') return <ShutterArt b={b} hung={!!props.house?.hung} up={!!props.house?.up} />;
  if (kind === 'leaning') return <LeaningArt b={b} what={props.rest} />;
  if (kind === 'lying') return <LyingLadder b={b} />;
  if (kind === 'bunting') return <BuntingArt b={b} colors={props.flags ?? []} />;
  if (kind === 'chandelier') return <ChandelierArt b={b} down={!!props.house?.down} full={!!props.house?.full} />;
  if (kind === 'music-box') return <MusicBoxArt b={b} open={props.open} pins={props.pins} fresh={props.fresh?.open} />;
  if (kind === 'flowerpot') return <FlowerpotArt b={b} stems={props.stems ?? 3} bloom={props.open ? props.bloom : undefined} fresh={props.fresh?.open} />;
  if (kind === 'basin') return <BasinArt b={b} drained={props.open} fresh={props.fresh?.open} />;
  if (kind === 'gear-box') return <GearBox b={b} open={props.open} gears={props.gears} fresh={props.fresh?.open} />;
  if (kind === 'rug') return <Rug b={b} variant={props.variant} tilt={tilt} moved={moved} fresh={props.fresh?.moved} />;
  if (kind === 'footprints') return <Footprints b={b} trail={props.trail} />;
  if (kind === 'floorboard') return <Floorboard b={b} moved={moved} fresh={props.fresh?.moved} />;
  if (kind === 'dumbwaiter') return <Dumbwaiter b={b} open={props.open} shaft={props.shaft} lock={props.lock} fresh={props.fresh?.open} />;
  const frame = { stroke: '#4A3410', 'stroke-width': 3 } as const;
  if (kind === 'clock') {
    return (
      <g>
        <circle cx={b.x + b.w / 2 + 3} cy={b.y + b.h / 2 + 4} r={b.w / 2} fill="#000" opacity="0.15" />
        <circle cx={b.x + b.w / 2} cy={b.y + b.h / 2} r={b.w / 2} fill="url(#g-brass)" {...frame} />
        <circle cx={b.x + b.w / 2} cy={b.y + b.h / 2} r={b.w / 2 - 8} fill="#F6F0DE" stroke="#4A3410" stroke-width="1.5" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const r1 = b.w / 2 - 12;
          const r2 = b.w / 2 - (i % 3 ? 16 : 20);
          return <line key={i} x1={b.x + b.w / 2 + Math.cos(a) * r1} y1={b.y + b.h / 2 + Math.sin(a) * r1} x2={b.x + b.w / 2 + Math.cos(a) * r2} y2={b.y + b.h / 2 + Math.sin(a) * r2} stroke="#4A3410" stroke-width={i % 3 ? 1.5 : 3} />;
        })}
        {clockStyle === 'ticking' ? <LiveHands b={b} /> : time && <ClockHands b={b} time={time} only={props.hand} />}
        {clockStyle === 'cracked' && <Cracks cx={b.x + b.w / 2} cy={b.y + b.h / 2} r={b.w / 2 - 8} />}
      </g>
    );
  }
  if (kind === 'painting') {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    // A painting hiding something hangs askew; lifted, it shows the hiding place.
    const t = moved ? `translate(0 ${-b.h * 0.55}) rotate(-10 ${cx} ${cy})` : tilt ? `rotate(5 ${cx} ${cy})` : '';
    return (
      <g>
        {moved && <Cavity r={{ x: b.x + b.w * 0.2, y: b.y + b.h * 0.2, w: b.w * 0.6, h: b.h * 0.6 }} />}
        <Move on={props.fresh?.moved} kind="slide" from={`translateY(${b.h * 0.55}px)`}>
        <g transform={t}>
          <rect x={b.x + 3} y={b.y + 4} width={b.w} height={b.h} fill="#000" opacity="0.15" />
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={props.tint ? colorDef(props.tint).hex : 'url(#g-brass-dark)'} {...frame} />
          <rect x={b.x + b.w * 0.07} y={b.y + b.h * 0.09} width={b.w * 0.86} height={b.h * 0.82} fill="#E9E2C8" />
          {scene ? null : motif ? (
            <MotifIcon motif={motif} x={cx} y={cy} r={Math.min(b.w, b.h) * 0.26} color="#5A4A33" />
          ) : (
            <path
              d={`M${b.x + b.w * 0.07} ${b.y + b.h * 0.91} L${b.x + b.w * 0.32} ${b.y + b.h * 0.5} L${b.x + b.w * 0.52} ${b.y + b.h * 0.72} L${b.x + b.w * 0.72} ${b.y + b.h * 0.4} L${b.x + b.w * 0.93} ${b.y + b.h * 0.91} z`}
              fill="#9DAA86"
            />
          )}
          {props.tint && [0.5].map((f) => <Glyph key={f} color={props.tint as PropColor} x={cx} y={b.y + b.h * 0.955} r={b.h * 0.035} />)}
        </g>
        </Move>
      </g>
    );
  }
  // Notices: a paper sheet pinned to the wall, or a framed chalk board.
  const board = kind === 'whiteboard';
  return (
    <g>
      <rect x={b.x + 3} y={b.y + 4} width={b.w} height={b.h} fill="#000" opacity="0.15" />
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="3" fill={board ? '#33403A' : '#F3ECD6'} stroke={board ? '#5A3E1C' : '#B9A57A'} stroke-width={board ? 8 : 2} />
      {!board && <circle cx={b.x + b.w / 2} cy={b.y + 8} r="4" fill="url(#g-brass)" stroke="#4A3410" />}
      {!board && props.ink && <InkScribbles b={b} digits={props.ink.digits} shown={props.ink.shown} />}
      {/* A child's drawing: a big crayon picture and a wobbly line of grass. */}
      {!board && motif && (
        <g>
          <MotifIcon motif={motif} x={b.x + b.w / 2} y={b.y + b.h * 0.42} r={b.w * 0.26} color="#D9861C" />
          <path d={`M${b.x + b.w * 0.1} ${b.y + b.h * 0.84} q${b.w * 0.1} -${b.h * 0.05} ${b.w * 0.2} 0 t${b.w * 0.2} 0 t${b.w * 0.2} 0 t${b.w * 0.2} 0`} fill="none" stroke={colorDef('green').hex} stroke-width={b.w * 0.03} stroke-linecap="round" />
        </g>
      )}
    </g>
  );
}

export function ObjectArt(props: ArtProps) {
  const piece = pieceFor(props.kind, props.variant);
  if (piece) return <PieceArt {...props} piece={piece} />;
  return <FlatArt {...props} />;
}

/**
 * A doorway between areas. Open, it looks like an open door: a dark opening in
 * the frame with the door swung back against the wall. Locked, a closed door.
 * No arrows: she can see where she can go.
 */
export interface DoorFixture {
  look: FixtureLook;
  emblem?: Emblem;
  marks?: KeypadMark[];
}

/** A brass plate over the door art's own keyhole, so only the painted lock reads as a lock. */
function DoorPlate({ x, y, s }: { x: number; y: number; s: number }) {
  return <rect x={x - 11 * s} y={y - 22 * s} width={22 * s} height={44 * s} rx={5 * s} fill="url(#g-brass)" stroke="#5A4214" stroke-width={1.2 * s} />;
}

export function Doorway({ piece, b, open, right, fixture }: { piece: Piece; b: Box; open: boolean; right: boolean; fixture?: DoorFixture }) {
  if (!open) {
    // The art is stretched to fill the box, so its keyholes sit at fixed fractions of it.
    const r = b;
    const s = r.w / 230;
    // The black double door has a keyhole in each leaf; the lock sits on the leaf that opens.
    const lockX = r.x + r.w * (right ? 0.29 : 0.73);
    const plateX = r.x + r.w * (right ? 0.73 : 0.29);
    const y = r.y + r.h * 0.48;
    return (
      <g>
        <PieceImage piece={piece} r={b} />
        <DoorPlate x={plateX} y={y} s={s} />
        <DoorPlate x={lockX} y={y} s={s} />
        {lockArt(fixture?.look ?? 'padlock', lockX, y, s * 1.3, fixture?.emblem, fixture?.marks)}
      </g>
    );
  }
  const frame = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.05, w: b.w * 0.84, h: b.h * 0.95 };
  const leafW = b.w * 0.26;
  // The door swings toward the room, against the wall on its hinge side.
  const leafX = right ? frame.x - leafW + 4 : frame.x + frame.w - 4;
  return (
    <g>
      <rect x={frame.x - 8} y={frame.y - 10} width={frame.w + 16} height={frame.h + 10} fill="#5A3E1C" stroke="#3A2810" stroke-width="3" />
      <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} fill="url(#g-hole)" />
      <rect x={frame.x} y={frame.y + frame.h - 14} width={frame.w} height="14" fill="#000" opacity="0.25" />
      <ArtRegion piece={piece} f={{ x0: 0, y0: 0, x1: 1, y1: 1 }} dest={{ x: leafX, y: frame.y - 6, w: leafW, h: frame.h + 6 }} />
      <rect x={leafX} y={frame.y - 6} width={leafW} height={frame.h + 6} fill="#000" opacity="0.2" />
    </g>
  );
}
