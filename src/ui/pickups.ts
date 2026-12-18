// Where things she has uncovered (but not picked up) lie, so the close-up can
// draw them large and clickable and the room view small, in the same places.

import { partKey } from '../core/play';
import type { ItemDef, Room, RoomObject, RoomState } from '../core/types';
import { variantFor } from './artState';
import { fitRect, pieceFor } from './glitchArt';
import { cubbyBox, doorBox, partBoxes, propLine, type Box } from './ObjectArt';

export interface Spot {
  id: string;
  x: number;
  y: number;
  /** How large it is drawn in the room (half size unless it stands out in the open). */
  s?: number;
}

/** How far below its middle each small thing touches down, at size 1. Papers and the rest: about 18. */
function baseOf(item: ItemDef | undefined): number {
  if (!item) return 18;
  if (item.kind === 'gear') return item.name.includes('large') ? 36 : item.name.includes('small') ? 22 : 29;
  const base: Partial<Record<ItemDef['kind'], number>> = { key: 13, magnet: 22, matches: 15, fuse: 16, 'tap-handle': 26, screwdriver: 9, crowbar: 13, cord: 24, soap: 21, spoon: 20, mouse: 18, needle: 17, letter: 22, eyepiece: 15, brush: 15, candle: 25, winder: 14 };
  return base[item.kind] ?? 18;
}

/** For things out in the open: how large they are, and how far below their middle they touch down, at size 1. */
const OPEN_SIZE: Partial<Record<ItemDef['kind'], { s: number; base: number }>> = {
  kettle: { s: 0.95, base: 20 },
  oil: { s: 0.85, base: 28 },
  shade: { s: 0.95, base: 22 },
  can: { s: 0.95, base: 20 },
  matches: { s: 0.5, base: 15 },
  ladle: { s: 0.9, base: 15 },
  newspaper: { s: 0.9, base: 20 },
  paintbox: { s: 0.85, base: 19 },
  pendulum: { s: 0.95, base: 20 },
};

/** Where things stand on a piece: how far along it, and the height of its top. */
function topOf(o: RoomObject, b: Box, r: Box): { x: number; y: number } {
  if (o.kind === 'cookstove') return { x: b.x + b.w * 0.25, y: b.y + b.h * 0.285 };
  if (o.kind === 'fireplace') return { x: b.x + b.w * 0.22, y: b.y - b.h * 0.055 };
  if (o.kind === 'wall-shelf') return { x: b.x + b.w * 0.5, y: propLine(o.kind, b).y };
  if (o.kind === 'workbench') return { x: r.x + r.w * 0.5, y: r.y + r.h * 0.09 };
  return { x: r.x + r.w * 0.5, y: r.y + r.h * 0.02 };
}

function row(ids: string[], r: Box, shift = 0, at = 0.5): Spot[] {
  const step = r.w / (ids.length + 1);
  return ids.map((id, i) => ({ id, x: r.x + shift + step * (i + 1), y: r.y + r.h * at }));
}

export function pickupSpots(room: Room, rs: RoomState, o: RoomObject, box: Box): Spot[] {
  const v = variantFor(room, o);
  const here = (id: string) => rs.revealed.includes(id);
  const out: Spot[] = [];
  // Side by side, each resting on the same shelf or floor.
  const resting = (ids: string[], r: Box, floor: number): Spot[] => row(ids, r).map((p) => ({ ...p, y: r.y + r.h * floor - baseOf(room.items.find((i) => i.id === p.id)) * 0.5 }));
  if (o.container && rs.openedContainers.includes(o.id)) {
    const ids = o.container.contents.map((c) => c.id).filter(here);
    const r = doorBox(o.kind, box, v);
    // In a barrel or a drained basin they lie in a heap; anywhere else on the bottom shelf.
    out.push(...(o.kind === 'crate' || o.kind === 'basin' ? row(ids, r, 0, 0.8) : resting(ids, r, 0.97)));
  }
  if (o.searchable) {
    const parts = partBoxes(o.kind, box, o.parts, v);
    parts.forEach((r, p) => {
      if (!rs.searched.includes(partKey(o.id, p))) return;
      const drawer = o.kind === 'desk' || o.kind === 'workbench' || (o.kind === 'bookshelf' && p === parts.length - 1);
      const ids = o.hidden.filter((h) => h.part === p).map((h) => h.content.id).filter(here);
      out.push(...(drawer ? row(ids, { ...r, y: r.y + r.h * 0.42 }) : o.kind === 'bookshelf' ? resting(ids, r, 0.98) : row(ids, r)));
    });
  }
  if (o.secret && rs.moved.includes(o.id)) {
    const ids = o.secret.map((c) => c.id).filter(here);
    const r = cubbyBox(o.kind, box, v);
    // Under a rug or a board they lie on the floor; behind something they stand in the hollow.
    out.push(...(o.kind === 'rug' || o.kind === 'floorboard' ? row(ids, r) : resting(ids, r, 0.94)));
  }
  // Out in the open: standing on top of it, or the thing itself against the wall or on the floor.
  for (const c of o.out ?? []) {
    if (!here(c.id)) continue;
    if (o.kind === 'leaning' || o.kind === 'lying') {
      out.push({ id: c.id, x: box.x + box.w / 2, y: box.y + box.h / 2 });
      continue;
    }
    const piece = pieceFor(o.kind, v);
    const at = topOf(o, box, piece ? fitRect(piece, box) : box);
    const kind = room.items.find((i) => i.id === c.id)?.kind;
    const size = (kind && OPEN_SIZE[kind]) ?? { s: 0.5, base: 14 };
    out.push({ id: c.id, x: at.x, y: at.y - size.base * size.s, s: size.s });
  }
  // Set pieces: what floats up in the vase, what lands in the ash.
  if (o.held) out.push(...(o.kind === 'fireplace' ? resting(o.held.map((c) => c.id).filter(here), { ...doorBox(o.kind, box, v), y: box.y, h: box.h }, 0.94) : row(o.held.map((c) => c.id).filter(here), doorBox(o.kind, box, v))));
  return out;
}
