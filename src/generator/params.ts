// Difficulty parameters by room number (technical design doc, "Difficulty"
// and "Areas by difficulty").
//
// Rooms are sized like a real escape room: several areas, 3 or more lines of
// clues open at once that converge on the exit door's locks, and chains long
// enough for 15+ minutes. Areas sit side by side and on floors above and below (v9).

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
    return { areasLo: 5, areasHi: 6, threadsLo: 4, threadsHi: 4, stepsLo: 24, stepsHi: 28, codeLength: 3, herrings: 1, lockedWalkwayOutOf4: 3, minLocks: 8, scoreLo: 65, scoreHi: 110 };
  }
  if (roomNumber <= 10) {
    return { areasLo: 6, areasHi: 7, threadsLo: 4, threadsHi: 4, stepsLo: 28, stepsHi: 33, codeLength: 3, herrings: 2, lockedWalkwayOutOf4: 3, minLocks: 9, scoreLo: 72, scoreHi: 125 };
  }
  if (roomNumber <= 25) {
    return { areasLo: 7, areasHi: 8, threadsLo: 4, threadsHi: 4, stepsLo: 32, stepsHi: 37, codeLength: 4, herrings: 2, lockedWalkwayOutOf4: 3, minLocks: 9, scoreLo: 82, scoreHi: 135 };
  }
  return { areasLo: 8, areasHi: 8, threadsLo: 4, threadsHi: 4, stepsLo: 34, stepsHi: 38, codeLength: 4, herrings: 3, lockedWalkwayOutOf4: 3, minLocks: 10, scoreLo: 88, scoreHi: 140 };
}
