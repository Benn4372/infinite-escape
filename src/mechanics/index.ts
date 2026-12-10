// Mechanic registry: pure logic metadata, no UI imports.
//
// Milestone 1 ships three mechanics. Each records the generator version that
// introduced it, so adding a mechanic later never reshuffles the picks made
// for rooms built by an older generator version.

export type MechanicId = 'combination-lock' | 'key-lock' | 'hidden-object';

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
  { id: 'combination-lock', introducedIn: 1, minRoom: 1, weight: 10, cost: 2 },
  { id: 'key-lock', introducedIn: 1, minRoom: 1, weight: 10, cost: 1 },
  { id: 'hidden-object', introducedIn: 1, minRoom: 1, weight: 10, cost: 1 },
];

export function mechanicsFor(generatorVersion: number, roomNumber: number): MechanicInfo[] {
  return MECHANICS.filter((m) => m.introducedIn <= generatorVersion && m.minRoom <= roomNumber);
}

/** Lower the weight of mechanics used in recent rooms, never below 2. */
export function recentPenaltyWeight(m: MechanicInfo, recent: { mechanics: string[] }[]): number {
  let uses = 0;
  for (const r of recent) if (r.mechanics.includes(m.id)) uses++;
  return Math.max(2, m.weight - 3 * uses);
}
