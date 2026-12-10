// Difficulty parameters by room number (technical design doc, "Difficulty"
// and "Areas by difficulty").
//
// Rooms are sized like a real escape room: several areas, 3 or more lines of
// clues open at once that converge on the exit door's locks, and chains long
// enough for 15+ minutes. Milestone 1 joins areas with walkways only.

export interface GenParams {
  areasLo: number;
  areasHi: number;
  /** Parallel lines of clues; each ends at its own lock on the exit door. */
  threadsLo: number;
  threadsHi: number;
  /** Target number of required actions (locks opened + useful searches), whole room. */
  stepsLo: number;
  stepsHi: number;
  codeLength: number;
  herrings: number;
  /** Chance (out of 4) that a walkway between areas is locked. */
  lockedWalkwayOutOf4: number;
  /** Fewest locks a room may have, so even room 1 is a proper room. */
  minLocks: number;
  /** Accepted band for the solver's difficulty score. */
  scoreLo: number;
  scoreHi: number;
}

export function paramsFor(roomNumber: number): GenParams {
  if (roomNumber <= 3) {
    return { areasLo: 3, areasHi: 3, threadsLo: 3, threadsHi: 3, stepsLo: 10, stepsHi: 13, codeLength: 3, herrings: 1, lockedWalkwayOutOf4: 2, minLocks: 5, scoreLo: 30, scoreHi: 80 };
  }
  if (roomNumber <= 10) {
    return { areasLo: 3, areasHi: 4, threadsLo: 3, threadsHi: 3, stepsLo: 13, stepsHi: 17, codeLength: 3, herrings: 2, lockedWalkwayOutOf4: 2, minLocks: 6, scoreLo: 38, scoreHi: 100 };
  }
  if (roomNumber <= 25) {
    return { areasLo: 4, areasHi: 5, threadsLo: 3, threadsHi: 4, stepsLo: 16, stepsHi: 22, codeLength: 4, herrings: 2, lockedWalkwayOutOf4: 3, minLocks: 7, scoreLo: 46, scoreHi: 130 };
  }
  return { areasLo: 5, areasHi: 5, threadsLo: 4, threadsHi: 4, stepsLo: 20, stepsHi: 26, codeLength: 4, herrings: 3, lockedWalkwayOutOf4: 3, minLocks: 9, scoreLo: 56, scoreHi: 160 };
}
