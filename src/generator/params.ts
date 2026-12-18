// How big and how hard a house is.
//
// Rooms are sized like a real escape room: several areas, 3 or more lines of
// clues open at once that converge on the exit door's locks, and chains long
// enough for 15+ minutes. Areas sit side by side and on floors above and below (v9);
// v12 made every tier about a quarter longer. v17 gave back some of that:
// set pieces (uses) take longer to think through than the fetching they replace.
// v18 builds each house around a few long set pieces and cuts the rest: about
// half the locks, and half the drawers to look in. v19 has no empty furniture to
// search at all, and fits the same puzzles into fewer areas.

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
  /** Fewest locks and uses together a house may have, so that none is slight. */
  minLocks: number;
  /** Accepted band for the solver's difficulty score. */
  scoreLo: number;
  scoreHi: number;
}

/**
 * The same for every room, from the first: she knows escape rooms, so nothing
 * warms up. (Until v19 rooms 1 to 25 were smaller and easier.)
 */
export const PARAMS: GenParams = {
  areasLo: 5,
  areasHi: 6,
  threadsLo: 3,
  threadsHi: 3,
  stepsLo: 16,
  stepsHi: 20,
  hides: 3,
  drawings: 2,
  spots: 2,
  codeLength: 4,
  herrings: 1,
  doors: 3,
  minLocks: 16,
  scoreLo: 40,
  scoreHi: 200,
};
