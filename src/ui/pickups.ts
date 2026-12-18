// Where things she has uncovered (but not picked up) lie, so the close-up can
// draw them large and clickable and the room view small, in the same places.

import { partKey } from '../core/play';
import type { Room, RoomObject, RoomState } from '../core/types';
import { variantFor } from './artState';
import { fitRect, pieceFor } from './glitchArt';
import { cubbyBox, doorBox, partBoxes, type Box } from './ObjectArt';

export interface Spot {
  id: string;
  x: number;
  y: number;
}

function row(ids: string[], r: Box, shift = 0, at = 0.5): Spot[] {
  const step = r.w / (ids.length + 1);
  return ids.map((id, i) => ({ id, x: r.x + shift + step * (i + 1), y: r.y + r.h * at }));
}

export function pickupSpots(room: Room, rs: RoomState, o: RoomObject, box: Box): Spot[] {
  const v = variantFor(room, o);
  const here = (id: string) => rs.revealed.includes(id);
  const out: Spot[] = [];
  if (o.container && rs.openedContainers.includes(o.id)) {
    out.push(...row(o.container.contents.map((c) => c.id).filter(here), doorBox(o.kind, box, v), 0, 0.8));
  }
  if (o.searchable) {
    const parts = partBoxes(o.kind, box, o.parts, v);
    parts.forEach((r, p) => {
      if (!rs.searched.includes(partKey(o.id, p))) return;
      const drawer = o.kind === 'desk' || o.kind === 'workbench' || (o.kind === 'bookshelf' && p === parts.length - 1);
      const pulled = drawer ? { ...r, y: r.y + r.h * 0.42 } : r;
      out.push(...row(o.hidden.filter((h) => h.part === p).map((h) => h.content.id).filter(here), pulled));
    });
  }
  if (o.secret && rs.moved.includes(o.id)) {
    out.push(...row(o.secret.map((c) => c.id).filter(here), cubbyBox(o.kind, box, v)));
  }
  // In plain sight, standing on top of it.
  if (o.out) {
    const piece = pieceFor(o.kind, v);
    const r = piece ? fitRect(piece, box) : box;
    out.push(...row(o.out.map((c) => c.id).filter(here), { ...r, y: r.y - 24, h: 10 }));
  }
  // Set pieces: what floats up in the vase, what lands in the ash.
  if (o.held) out.push(...row(o.held.map((c) => c.id).filter(here), doorBox(o.kind, box, v)));
  return out;
}
