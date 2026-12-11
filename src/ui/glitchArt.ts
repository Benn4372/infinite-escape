// Furniture art from the Glitch furniture set (Tiny Speck, CC0; see
// public/art/CREDITS.md). Each piece maps to a game object kind.
//
// `crop` is the painted area of the SVG (measured from its pixels), so the art
// fills an object's box with no empty margin. Areas inside a piece (drawers,
// doors, shelves, where a lock sits) are fractions of that cropped area, and
// both the room view and the close-up use them: whatever is opened up close
// shows in the same spot from across the room.

import type { ObjectKind } from '../core/types';
import type { Box } from './ObjectArt';

export interface Frac {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface Piece {
  file: string;
  /** The SVG's own width and height. */
  size: [number, number];
  /** Painted area of the SVG in its own units: [x0, y0, x1, y1]. */
  crop: [number, number, number, number];
  /** Where the doors are, for containers (drawn dark when open). */
  door?: Frac;
  /** Searchable parts in order: drawers, shelves, the vase mouth. */
  parts?: Frac[];
  /** Where a lock fixture sits. */
  lock?: { x: number; y: number };
}

export const PIECES: Partial<Record<ObjectKind, Piece>> = {
  cabinet: { file: 'furniture_largecabinet_mahogany_wood_large_cabinet.svg', size: [160, 167], crop: [18.5, 14, 139.3, 167], door: { x0: 0.08, y0: 0.08, x1: 0.92, y1: 0.86 }, lock: { x: 0.74, y: 0.4 } },
  locker: { file: 'furniture_tallcabinet_mahogany_wood_tall_cabinet.svg', size: [213, 215], crop: [24.3, 15.5, 185.3, 215], door: { x0: 0.1, y0: 0.08, x1: 0.9, y1: 0.8 }, lock: { x: 0.66, y: 0.45 } },
  'filing-cabinet': { file: 'furniture_tallcabinet_basic_white_tall_cabinet.svg', size: [203, 214], crop: [21.3, 17.5, 180.8, 214], door: { x0: 0.1, y0: 0.08, x1: 0.9, y1: 0.8 }, lock: { x: 0.66, y: 0.45 } },
  toolbox: { file: 'furniture_mediumcabinet_basic_white_medium_cabinet.svg', size: [160, 167], crop: [16.8, 9.5, 142.5, 167], door: { x0: 0.08, y0: 0.08, x1: 0.92, y1: 0.86 }, lock: { x: 0.68, y: 0.48 } },
  safe: { file: 'furniture_sidetable_mahogany_museum_pedestal.svg', size: [59, 60], crop: [0, 21.5, 59, 60], door: { x0: 0.08, y0: 0.22, x1: 0.92, y1: 0.95 }, lock: { x: 0.5, y: 0.66 } },
  crate: { file: 'furniture_roomdeco_barrel.svg', size: [61, 77], crop: [0, 18.3, 60.3, 77], door: { x0: 0.1, y0: 0.04, x1: 0.9, y1: 0.24 }, lock: { x: 0.5, y: 0.12 } },
  'wall-panel': { file: 'furniture_wallcabinet_wallcabinet_stainlesssteel.svg', size: [86, 116], crop: [0, 0, 86, 108.8], door: { x0: 0.12, y0: 0.1, x1: 0.88, y1: 0.9 }, lock: { x: 0.5, y: 0.5 } },
  desk: {
    file: 'furniture_desk_rolltop_desk.svg',
    size: [189, 119],
    crop: [13.3, 25, 172.5, 119],
    parts: [
      { x0: 0.06, y0: 0.66, x1: 0.36, y1: 0.99 },
      { x0: 0.4, y0: 0.64, x1: 0.92, y1: 0.82 },
    ],
  },
  workbench: { file: 'furniture_table_wood_end_table.svg', size: [62, 61], crop: [0, 15.3, 62, 61], parts: [{ x0: 0.22, y0: 0.7, x1: 0.78, y1: 0.97 }] },
  bookshelf: {
    file: 'furniture_bookcase_bookcase_warpedwood.svg',
    size: [148, 215],
    crop: [0, 21, 148, 215],
    parts: [
      { x0: 0.19, y0: 0.05, x1: 0.81, y1: 0.3 },
      { x0: 0.19, y0: 0.32, x1: 0.81, y1: 0.54 },
      { x0: 0.19, y0: 0.56, x1: 0.81, y1: 0.77 },
      { x0: 0.19, y0: 0.8, x1: 0.81, y1: 0.95 },
    ],
  },
  plant: { file: 'furniture_roomdeco_vase_of_buttercup__roses.svg', size: [57, 153], crop: [0, 27.3, 57, 153], parts: [{ x0: 0.22, y0: 0.4, x1: 0.78, y1: 0.5 }] },
  'wall-shelf': { file: 'furniture_shelf_basic_wood_wall_shelf.svg', size: [224, 77], crop: [0, 3.8, 224, 33.5] },
  'specimen-tank': { file: 'furniture_fireplace_wood_stove.svg', size: [143, 232], crop: [1, 34.8, 139.8, 232], parts: [{ x0: 0.22, y0: 0.71, x1: 0.78, y1: 0.96 }] },
  'exit-door': { file: 'furniture_door_basic_brown_door.svg', size: [130, 180], crop: [6, 24.8, 127.8, 180] },
};

/** Alternative pieces for a kind, so a room with two cabinets can show two different ones. */
export const VARIANTS: Partial<Record<ObjectKind, Piece[]>> = {
  desk: [
    {
      file: 'furniture_desk.svg',
      size: [189, 73],
      crop: [14.8, 22, 174, 73],
      parts: [
        { x0: 0.07, y0: 0.47, x1: 0.49, y1: 0.78 },
        { x0: 0.51, y0: 0.47, x1: 0.93, y1: 0.78 },
      ],
    },
  ],
  cabinet: [
    { file: 'furniture_largecabinet_basic_white_large_cabinet.svg', size: [160, 167], crop: [16.8, 9.5, 142.5, 167], door: { x0: 0.08, y0: 0.08, x1: 0.92, y1: 0.86 }, lock: { x: 0.74, y: 0.4 } },
  ],
  bookshelf: [
    {
      file: 'furniture_bookcase.svg',
      size: [152, 159],
      crop: [14, 21, 139, 159],
      parts: [
        { x0: 0.1, y0: 0.06, x1: 0.9, y1: 0.3 },
        { x0: 0.1, y0: 0.33, x1: 0.9, y1: 0.55 },
        { x0: 0.1, y0: 0.58, x1: 0.9, y1: 0.78 },
        { x0: 0.1, y0: 0.8, x1: 0.9, y1: 0.97 },
      ],
    },
  ],
};

/** The door between areas. */
/** What the inside of each piece is made of, so opening it shows its own wood or steel. */
export interface Inside {
  tone: string;
  shelves?: number;
  metal?: boolean;
}

const INSIDE: Record<string, Inside> = {
  'furniture_largecabinet_mahogany_wood_large_cabinet.svg': { tone: '#5C2C20', shelves: 1 },
  'furniture_largecabinet_basic_white_large_cabinet.svg': { tone: '#D6CFBE', shelves: 1 },
  'furniture_tallcabinet_mahogany_wood_tall_cabinet.svg': { tone: '#5C2C20', shelves: 2 },
  'furniture_tallcabinet_basic_white_tall_cabinet.svg': { tone: '#D6CFBE', shelves: 2 },
  'furniture_mediumcabinet_basic_white_medium_cabinet.svg': { tone: '#D6CFBE', shelves: 1 },
  'furniture_sidetable_mahogany_museum_pedestal.svg': { tone: '#4E2418' },
  'furniture_roomdeco_barrel.svg': { tone: '#6A4424' },
  'furniture_wallcabinet_wallcabinet_stainlesssteel.svg': { tone: '#9AA3A6', metal: true, shelves: 1 },
  'furniture_desk_rolltop_desk.svg': { tone: '#6B4426' },
  'furniture_desk.svg': { tone: '#B89C62' },
  'furniture_table_wood_end_table.svg': { tone: '#5E3A20' },
  'furniture_bookcase_bookcase_warpedwood.svg': { tone: '#5A2E20' },
  'furniture_bookcase.svg': { tone: '#5A3420' },
  'furniture_roomdeco_vase_of_buttercup__roses.svg': { tone: '#8E9496' },
};

/** A wooden niche, for holes behind paintings and furniture. */
export const NICHE: Inside = { tone: '#5A4030' };

export function insideOf(p: Piece | undefined): Inside {
  return (p && INSIDE[p.file]) ?? NICHE;
}

export const WALKWAY_DOOR: Piece = { file: 'furniture_door_black_polished_door.svg', size: [116, 175], crop: [4.3, 11.3, 111.8, 175] };

/** The piece for a kind; `variant` (any whole number) picks among the alternatives. */
export function pieceFor(kind: ObjectKind, variant = 0): Piece | undefined {
  const main = PIECES[kind];
  if (!main) return undefined;
  const all = [main, ...(VARIANTS[kind] ?? [])];
  return all.at(Math.abs(variant) % all.length);
}

/** A stable variant number for an object id, so both views always agree. */
export function variantOf(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** The painted area fitted inside a box: bottom-centred, proportions kept. */
export function fitRect(p: Piece, b: { x: number; y: number; w: number; h: number }) {
  const aw = p.crop[2] - p.crop[0];
  const ah = p.crop[3] - p.crop[1];
  const k = Math.min(b.w / aw, b.h / ah);
  const w = aw * k;
  const h = ah * k;
  return { x: b.x + (b.w - w) / 2, y: b.y + b.h - h, w, h };
}

export function pieceUrl(p: Piece): string {
  return `${import.meta.env.BASE_URL}art/glitch/${p.file}`;
}

/** Width over height of the painted area. */
export function aspect(p: Piece): number {
  return (p.crop[2] - p.crop[0]) / (p.crop[3] - p.crop[1]);
}

export function fracRect(r: Box, f: Frac): Box {
  return { x: r.x + r.w * f.x0, y: r.y + r.h * f.y0, w: r.w * (f.x1 - f.x0), h: r.h * (f.y1 - f.y0) };
}
