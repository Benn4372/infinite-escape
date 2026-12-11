// Mechanic registry: pure logic metadata, no UI imports.
//
// Each mechanic records the generator version that introduced it, so adding
// one later never reshuffles the picks made by an older generator version.
// v2 replaced direct clues with deductions; v3 added tool locks; v7 replaced
// instruction-giving puzzles with observation (pictures, clock, secret spots, key emblems).

export type MechanicId = 'count-code' | 'picture-code' | 'clock-code' | 'key-lock' | 'tool-lock' | 'hidden-object' | 'secret-spot';

export type LockMechanic = Exclude<MechanicId, 'hidden-object' | 'secret-spot'>;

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
  { id: 'key-lock', introducedIn: 1, minRoom: 1, weight: 9, cost: 1 },
  { id: 'tool-lock', introducedIn: 3, minRoom: 1, weight: 7, cost: 1 },
  { id: 'hidden-object', introducedIn: 1, minRoom: 1, weight: 10, cost: 1 },
  { id: 'secret-spot', introducedIn: 7, minRoom: 1, weight: 10, cost: 2 },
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
