// Where objects can go. Each area has a row of slots, and each slot has a
// wall layer (paintings, shelves, panels) and a floor layer (furniture).
// Tall furniture fills both layers of its slot.

import type { ObjectKind } from '../core/types';

export const SLOTS_PER_AREA = 7;

export type Layer = 'wall' | 'floor';

export const WALL_KINDS_ALL: ObjectKind[] = ['painting', 'poster', 'clock', 'whiteboard', 'wall-shelf', 'wall-panel', 'dumbwaiter'];
const TALL: ObjectKind[] = ['locker', 'bookshelf', 'specimen-tank', 'exit-door'];

export function layerOf(kind: ObjectKind): Layer {
  return WALL_KINDS_ALL.includes(kind) ? 'wall' : 'floor';
}

/** Layers an object of this kind occupies in its slot. */
export function layersUsed(kind: ObjectKind): Layer[] {
  if (TALL.includes(kind)) return ['wall', 'floor'];
  return [layerOf(kind)];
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
