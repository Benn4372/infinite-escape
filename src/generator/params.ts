// Difficulty parameters by room number (technical design doc, "Difficulty"
// and "Areas by difficulty"). Milestone 1 caps rooms at 3 areas joined by
// walkways; ladders, hatches and elevators arrive in milestone 2.

export interface GenParams {
  areasLo: number;
  areasHi: number;
  /** Target number of required actions (locks opened + useful searches). */
  stepsLo: number;
  stepsHi: number;
  codeLength: number;
  maxFragments: number;
  herrings: number;
  /** Chance (out of 4) that a walkway between areas is locked. */
  lockedWalkwayOutOf4: number;
  /** Accepted band for the solver's difficulty score. */
  scoreLo: number;
  scoreHi: number;
}

export function paramsFor(roomNumber: number): GenParams {
  if (roomNumber <= 3) {
    return { areasLo: 1, areasHi: 1, stepsLo: 2, stepsHi: 3, codeLength: 3, maxFragments: 1, herrings: 0, lockedWalkwayOutOf4: 0, scoreLo: 0, scoreHi: 12 };
  }
  if (roomNumber <= 10) {
    return { areasLo: 2, areasHi: 2, stepsLo: 3, stepsHi: 5, codeLength: 3, maxFragments: 2, herrings: 0, lockedWalkwayOutOf4: 2, scoreLo: 6, scoreHi: 22 };
  }
  if (roomNumber <= 25) {
    return { areasLo: 2, areasHi: 3, stepsLo: 5, stepsHi: 7, codeLength: 4, maxFragments: 3, herrings: 1, lockedWalkwayOutOf4: 2, scoreLo: 12, scoreHi: 34 };
  }
  return { areasLo: 3, areasHi: 3, stepsLo: 6, stepsHi: 8, codeLength: 4, maxFragments: 4, herrings: 2, lockedWalkwayOutOf4: 3, scoreLo: 16, scoreHi: 42 };
}
