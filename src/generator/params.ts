// Difficulty parameters by room number (technical design doc, "Difficulty"
// and "Areas by difficulty").
//
// Rooms are sized like a real escape room: several areas, 3 or more lines of
// clues open at once that converge on the exit door's locks, and chains long
// enough for 15+ minutes. Areas sit side by side and on floors above and below (v9);
// v12 made every tier about a quarter longer. v17 gave back some of that:
// set pieces (uses) take longer to think through than the fetching they replace.
// v18 builds each house around a few long set pieces and cuts the rest: about
// half the locks, and half the drawers to look in.

export interface GenParams {
  areasLo: number;
  areasHi: number;
  /** Parallel lines of clues; each ends at its own lock on the exit door. */
  threadsLo: number;
  threadsHi: number;
  /** Target number of required actions (locks opened + useful searches), whole room. */
  stepsLo: number;
  stepsHi: number;
  /** Set pieces to build the house around: hiding places, and drawings for code locks. */
  hides: number;
  drawings: number;
  /** Most other special hiding places (rug, photo, plan, basin, piano...). */
  spots: number;
  codeLength: number;
  herrings: number;
  /** How many doors and hatches between areas are locked. */
  doors: number;
  /** Fewest locks and uses together a house may have, so even room 1 is a proper one. */
  minLocks: number;
  /** Accepted band for the solver's difficulty score. */
  scoreLo: number;
  scoreHi: number;
}

export function paramsFor(roomNumber: number): GenParams {
  const base = { scoreLo: 40, scoreHi: 200 };
  if (roomNumber <= 3) return { ...base, areasLo: 5, areasHi: 5, threadsLo: 2, threadsHi: 2, doors: 2, stepsLo: 8, stepsHi: 11, hides: 2, drawings: 1, spots: 1, codeLength: 3, herrings: 1, minLocks: 9 };
  if (roomNumber <= 10) return { ...base, areasLo: 5, areasHi: 6, threadsLo: 2, threadsHi: 2, doors: 2, stepsLo: 10, stepsHi: 13, hides: 3, drawings: 1, spots: 1, codeLength: 3, herrings: 2, minLocks: 11 };
  if (roomNumber <= 25) return { ...base, areasLo: 6, areasHi: 7, threadsLo: 3, threadsHi: 3, doors: 3, stepsLo: 14, stepsHi: 18, hides: 3, drawings: 2, spots: 1, codeLength: 4, herrings: 2, minLocks: 15 };
  return { ...base, areasLo: 7, areasHi: 7, threadsLo: 3, threadsHi: 3, doors: 3, stepsLo: 16, stepsHi: 20, hides: 3, drawings: 2, spots: 2, codeLength: 4, herrings: 3, minLocks: 16 };
}
