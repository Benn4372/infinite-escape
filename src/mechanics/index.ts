// Mechanic registry: pure logic metadata, no UI imports.
//
// Each mechanic records the generator version that introduced it, so adding
// one later never reshuffles the picks made by an older generator version.
// Generator v2 replaced v1's direct "marker + digit" clues with deductions.

export type MechanicId = 'count-code' | 'legend-code' | 'order-code' | 'key-lock' | 'hidden-object';

export type LockMechanic = 'count-code' | 'legend-code' | 'order-code' | 'key-lock';

export interface MechanicInfo {
  id: MechanicId;
  introducedIn: number;
  minRoom: number;
  /** Base weight when the generator picks a lock type. */
  weight: number;
  /** Difficulty contribution when it appears in a room. */
  cost: number;
}

export const MECHANICS: MechanicInfo[] = [
  { id: 'count-code', introducedIn: 2, minRoom: 1, weight: 10, cost: 2 },
  { id: 'order-code', introducedIn: 2, minRoom: 1, weight: 10, cost: 3 },
  { id: 'legend-code', introducedIn: 2, minRoom: 4, weight: 10, cost: 3 },
  { id: 'key-lock', introducedIn: 1, minRoom: 1, weight: 7, cost: 1 },
  { id: 'hidden-object', introducedIn: 1, minRoom: 1, weight: 10, cost: 1 },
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
  return Math.max(2, m.weight - 3 * uses);
}
