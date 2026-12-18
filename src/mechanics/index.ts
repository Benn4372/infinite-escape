// Mechanic registry: pure logic metadata, no UI imports.
//
// Each mechanic records the generator version that introduced it, so adding
// one later never reshuffles the picks made by an older generator version.
// v2 replaced direct clues with deductions; v3 added tool locks; v7 replaced
// instruction-giving puzzles with observation (pictures, clock, secret spots);
// v9 added floors, footprints, gears, rugs, torn photos, paintings of rooms
// and the house plan, and dropped matching key shapes; v10 added the
// dumbwaiter; v11 let each kind of lock take more than one kind of clue, and
// one clue serve two locks; v12 added the house's own systems: a fuse box that
// lights a dark room, and valves that drain a basin; v13 added the number pad
// (hidden ink or numbered volumes), the piano, and the portrait's gaze;
// v14 retired the gaze, which was too vague a clue. Portraits still hang as
// decoration, and rooms made before still play. v15 gave the piano two
// octaves. v16 added keyholes to look through: a stopped clock may be read
// through the keyhole of a door that is still locked. (A music box and a
// wilted plant were built too, but are shelved: see USE_SHELVED_PIECES.)
// v17 added set pieces built from uses (hold this, click that): water from a
// tap in a kettle, a vase filled to float something up, a stove lit to boil
// the kettle so a drawing shows in the steam on a mirror, and a chimney a
// thing is knocked down to land in a fireplace below. See docs/set-pieces.md.
// v18 built each house around three to six set pieces that share their tools,
// with far fewer locks and drawers, and added the shadow lamp, the drain and
// the chandelier. v19 made every house as hard as the late ones, from room 1.
// v20 gave every lock at least two parts: the colors' order moved off the locks
// onto one string of flags that several puzzles share, the stopped clock became
// two clocks with a hand each, and a locked door may need what only its own
// keyhole shows. Retired: shelf-code, scene-clock, peep-clock, trail-code,
// route-code and pipe-code, each read straight off one clue. v21 put loose
// things where they would be kept, and small ones back in drawers. v22 added
// seven whole lines (see docs/set-pieces.md), and draws each house's lines from
// all of them, the ones she has not met lately first.

export type MechanicId =
  | 'count-code'
  | 'tile-code'
  | 'slide-code'
  | 'slide-color'
  | 'shelf-code'
  | 'scene-clock'
  | 'route-code'
  | 'picture-code'
  | 'clock-code'
  | 'trail-code'
  | 'pipe-code'
  | 'pipe-plan'
  | 'power-lock'
  | 'ink-code'
  | 'volume-code'
  | 'piano-code'
  | 'musicbox-tune'
  | 'bloom-color'
  | 'peep-clock'
  | 'steam-code'
  | 'shadow-code'
  | 'letter-code'
  | 'night-code'
  | 'moon-clock'
  | 'key-lock'
  | 'tool-lock'
  | 'gear-lock'
  | 'ladder-lock'
  | 'gaze-spot'
  | 'keyhole-part'
  | 'urn-spot'
  | 'chimney-spot'
  | 'drain-spot'
  | 'chandelier-spot'
  | 'cast-spot'
  | 'bucket-spot'
  | 'canvas-spot'
  | 'poke-spot'
  | 'mouse-spot'
  | 'water'
  | 'musicbox-spot'
  | 'hidden-object'
  | 'secret-spot'
  | 'rug-spot'
  | 'photo-spot'
  | 'scene-spot'
  | 'map-spot'
  | 'lift-spot';

export type LockMechanic =
  | 'count-code'
  | 'tile-code'
  | 'picture-code'
  | 'slide-code'
  | 'slide-color'
  | 'shelf-code'
  | 'clock-code'
  | 'scene-clock'
  | 'trail-code'
  | 'route-code'
  | 'pipe-code'
  | 'pipe-plan'
  | 'power-lock'
  | 'ink-code'
  | 'volume-code'
  | 'piano-code'
  | 'bloom-color'
  | 'peep-clock'
  | 'steam-code'
  | 'shadow-code'
  | 'letter-code'
  | 'night-code'
  | 'moon-clock'
  | 'key-lock'
  | 'tool-lock'
  | 'gear-lock'
  | 'ladder-lock';

export interface MechanicInfo {
  id: MechanicId;
  introducedIn: number;
  minRoom: number;
  /** Base weight when the generator picks a lock type. */
  weight: number;
  /** Difficulty contribution each time it appears in a room. */
  cost: number;
}

export const MECHANICS: MechanicInfo[] = [
  { id: 'count-code', introducedIn: 2, minRoom: 1, weight: 10, cost: 3 },
  { id: 'picture-code', introducedIn: 8, minRoom: 1, weight: 10, cost: 4 },
  { id: 'clock-code', introducedIn: 7, minRoom: 1, weight: 8, cost: 3 },
  { id: 'trail-code', introducedIn: 9, minRoom: 1, weight: 10, cost: 4 },
  { id: 'tile-code', introducedIn: 11, minRoom: 1, weight: 10, cost: 4 },
  { id: 'slide-code', introducedIn: 11, minRoom: 1, weight: 9, cost: 4 },
  { id: 'slide-color', introducedIn: 11, minRoom: 1, weight: 9, cost: 4 },
  { id: 'shelf-code', introducedIn: 11, minRoom: 1, weight: 10, cost: 3 },
  { id: 'scene-clock', introducedIn: 11, minRoom: 1, weight: 9, cost: 4 },
  { id: 'route-code', introducedIn: 11, minRoom: 1, weight: 9, cost: 4 },
  // The house's systems are placed by the generator itself, never picked for a lock.
  { id: 'pipe-code', introducedIn: 12, minRoom: 1, weight: 0, cost: 5 },
  { id: 'pipe-plan', introducedIn: 12, minRoom: 1, weight: 0, cost: 5 },
  { id: 'power-lock', introducedIn: 12, minRoom: 1, weight: 0, cost: 4 },
  { id: 'ink-code', introducedIn: 13, minRoom: 1, weight: 10, cost: 5 },
  { id: 'volume-code', introducedIn: 13, minRoom: 1, weight: 10, cost: 4 },
  { id: 'piano-code', introducedIn: 13, minRoom: 1, weight: 0, cost: 5 },
  // The piano's tune from a music box instead of sheet music: chosen with the piano.
  { id: 'musicbox-tune', introducedIn: 16, minRoom: 1, weight: 0, cost: 4 },
  { id: 'bloom-color', introducedIn: 16, minRoom: 1, weight: 10, cost: 4 },
  { id: 'peep-clock', introducedIn: 16, minRoom: 1, weight: 10, cost: 4 },
  // Set pieces (v17): uses that take thinking, not fetching.
  { id: 'steam-code', introducedIn: 17, minRoom: 1, weight: 14, cost: 6 },
  { id: 'shadow-code', introducedIn: 18, minRoom: 1, weight: 14, cost: 8 },
  // Whole lines of their own (v22).
  { id: 'letter-code', introducedIn: 22, minRoom: 1, weight: 14, cost: 8 },
  { id: 'night-code', introducedIn: 22, minRoom: 1, weight: 14, cost: 9 },
  { id: 'moon-clock', introducedIn: 22, minRoom: 1, weight: 0, cost: 3 },
  { id: 'cast-spot', introducedIn: 22, minRoom: 1, weight: 0, cost: 9 },
  { id: 'bucket-spot', introducedIn: 22, minRoom: 1, weight: 0, cost: 7 },
  { id: 'canvas-spot', introducedIn: 22, minRoom: 1, weight: 0, cost: 8 },
  { id: 'poke-spot', introducedIn: 22, minRoom: 1, weight: 0, cost: 6 },
  { id: 'mouse-spot', introducedIn: 22, minRoom: 1, weight: 0, cost: 8 },
  { id: 'drain-spot', introducedIn: 18, minRoom: 1, weight: 0, cost: 7 },
  { id: 'chandelier-spot', introducedIn: 18, minRoom: 1, weight: 0, cost: 6 },
  { id: 'urn-spot', introducedIn: 17, minRoom: 1, weight: 0, cost: 5 },
  { id: 'chimney-spot', introducedIn: 17, minRoom: 1, weight: 0, cost: 6 },
  { id: 'water', introducedIn: 17, minRoom: 1, weight: 0, cost: 2 },
  { id: 'key-lock', introducedIn: 1, minRoom: 1, weight: 9, cost: 1 },
  { id: 'tool-lock', introducedIn: 3, minRoom: 1, weight: 8, cost: 1 },
  { id: 'gear-lock', introducedIn: 9, minRoom: 1, weight: 14, cost: 4 },
  { id: 'ladder-lock', introducedIn: 9, minRoom: 1, weight: 0, cost: 2 },
  { id: 'hidden-object', introducedIn: 1, minRoom: 1, weight: 10, cost: 1 },
  { id: 'secret-spot', introducedIn: 7, minRoom: 1, weight: 10, cost: 2 },
  { id: 'rug-spot', introducedIn: 9, minRoom: 1, weight: 0, cost: 2 },
  { id: 'photo-spot', introducedIn: 9, minRoom: 1, weight: 0, cost: 4 },
  { id: 'scene-spot', introducedIn: 9, minRoom: 1, weight: 0, cost: 4 },
  { id: 'map-spot', introducedIn: 9, minRoom: 1, weight: 0, cost: 4 },
  { id: 'keyhole-part', introducedIn: 20, minRoom: 1, weight: 0, cost: 4 },
  { id: 'gaze-spot', introducedIn: 13, minRoom: 1, weight: 0, cost: 3 },
  { id: 'lift-spot', introducedIn: 10, minRoom: 1, weight: 0, cost: 3 },
  { id: 'musicbox-spot', introducedIn: 16, minRoom: 1, weight: 0, cost: 3 },
];

export function mechanicsFor(generatorVersion: number, roomNumber: number): MechanicInfo[] {
  return MECHANICS.filter((m) => m.introducedIn <= generatorVersion && m.minRoom <= roomNumber);
}

export function mechanicCost(id: string): number {
  return MECHANICS.find((m) => m.id === id)?.cost ?? 0;
}

/** Lower the weight of mechanics used in recent rooms, never below 2. */
export function recentPenaltyWeight(m: MechanicInfo, recent: { mechanics: string[] }[]): number {
  let uses = 0;
  for (const r of recent) if (r.mechanics.includes(m.id)) uses++;
  return Math.max(2, m.weight - 2 * uses);
}
