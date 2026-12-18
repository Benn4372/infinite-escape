// Where objects can go. Each area has a row of slots, and each slot has a
// wall layer (paintings, shelves, panels), a floor layer (furniture standing
// against the wall) and a ground layer (the open floor in front: rugs,
// footprints, a loose board). Tall furniture fills wall and floor.

import type { ObjectKind } from '../core/types';

export const SLOTS_PER_AREA = 7;

export type Layer = 'wall' | 'floor' | 'ground';

export const WALL_KINDS_ALL: ObjectKind[] = ['painting', 'poster', 'clock', 'whiteboard', 'wall-shelf', 'wall-panel', 'dumbwaiter', 'gear-box', 'fuse-box', 'valve-panel', 'portrait', 'book-row', 'mirror', 'window', 'chandelier', 'bunting', 'stainedglass'];
export const GROUND_KINDS: ObjectKind[] = ['rug', 'footprints', 'floorboard', 'drain', 'lying', 'floorkey'];
const TALL: ObjectKind[] = ['locker', 'bookshelf', 'specimen-tank', 'exit-door', 'chimney', 'lamp', 'tallclock', 'telescope', 'shutter', 'easel'];

export function layerOf(kind: ObjectKind): Layer {
  if (GROUND_KINDS.includes(kind)) return 'ground';
  return WALL_KINDS_ALL.includes(kind) ? 'wall' : 'floor';
}

/** Layers an object of this kind occupies in its slot. */
export function layersUsed(kind: ObjectKind): Layer[] {
  if (TALL.includes(kind)) return ['wall', 'floor'];
  return [layerOf(kind)];
}

/** How many slots it spans, from its own slot rightwards. A trail of footprints and a rug lie across two. */
export function slotSpan(kind: ObjectKind): number {
  return kind === 'footprints' || kind === 'rug' || kind === 'lying' || kind === 'piano' ? 2 : 1;
}

/** Every slot:layer an object takes. */
export function cellsOf(kind: ObjectKind, slot: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < slotSpan(kind); i++) for (const l of layersUsed(kind)) out.push(`${slot + i}:${l}`);
  return out;
}

/** Searchable parts: drawers, shelves, the pot. */
export const PARTS: Partial<Record<ObjectKind, number>> = {
  // Must match the drawers painted on each piece (src/ui/glitchArt.ts).
  desk: 2,
  workbench: 1,
  bookshelf: 4,
  plant: 1,
  // The stove's firebox.
  'specimen-tank': 1,
};
