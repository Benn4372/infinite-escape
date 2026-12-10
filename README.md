# Infinite Escape

A browser point-and-click escape room that generates a new, fair room every
time you escape. Built as a gift; runs entirely in the browser with no server.

Design docs (the source of truth for decisions):

- Technical design doc: https://claude.ai/artifact/FBrcbsyabURQjpZn9dd2T6
- Visual design doc: https://claude.ai/artifact/Pok1NZyUm5dft55JFvKecH

## Status: milestone 1 (core loop)

Done:

- Seeded generator (`src/generator/generate.ts`, generator v3): the exit door
  carries 3-4 locks, and each heads its own line of clues built by backward
  chaining, so several lines are open at once and converge at (or a few steps
  before) the door. Rooms have 3 to 5 areas joined by walkways, some locked,
  and take 30-50 actions to solve. Size by room number is in
  `src/generator/params.ts`.
- Puzzles follow one rule: clicking everything gives the pieces, never the
  answer. Every code needs a deduction:
  - count: keypad slots are colored; count the props of each color in the area
  - legend: a note of symbols, decoded with a chart of the same symbol set
  - order: paintings sharing a frame style each show a digit; a note names the
    frame and says to read them smallest to largest (or the reverse)
  Plus key locks (keys never name their lock), tool locks (screwdriver on a
  screwed panel, crowbar on a nailed crate) and hidden objects searched part by
  part (each drawer, each shelf). Used keys, tools and notes disappear once
  their lock is open.
- Close-ups are scenes, not menus, with one click per object: clicking a desk
  searches every drawer, and clicking a keyhole tries whatever you carry that
  fits. Clues are readable only up close, and the room view always shows the
  same state as the close-up (searched drawers, opened locks). No hover highlight; every object is
  inspectable. The notes tray holds only notes you picked up.
- Fairness validation (`src/generator/solver.ts`): a knowledge-aware solver
  that plays through the same `applyAction` as the game, a uniqueness check
  per lock, and a backtracking limit. Failed rooms retry deterministically;
  after 20 failures a simple guaranteed room is used.
- Game reducer (`src/core/state.ts`) and autosave (`src/save/saveService.ts`):
  checksum, backup, one writing tab (Web Locks, with a grace period so a
  reload never blocks itself).
- UI: room view (no map or area names), hands-on close-ups (`src/ui/CloseUp.tsx`), keypads,
  item and notes tray, phone portrait and landscape layouts, reduced motion,
  text size.
- Furniture art from the Glitch set by Tiny Speck (CC0): 17 hand-painted SVGs
  in `public/art/glitch/`, mapped to object kinds in `src/ui/glitchArt.ts`.
  Each piece's drawers, doors and lock spot are defined there once and used by
  both the room view and the close-up. Locks, paintings, notice boards and the
  counting props are still drawn in code. Credits: `src/assets/manifest.json`
  (shown on the title screen).
- Dev-only page `artcheck.html` (with `npm run dev`) shows every piece closed
  and opened with its areas outlined, for lining them up with the art.

Not yet (later milestones): ladders, hatches and elevators; the other five
mechanics; hints; the tutorial room; save codes; sound; themes; offline/Home
Screen support; fonts; painted versions of locks, paintings and props.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173.

For puzzle testing, the dev server can jump straight to any room:
`http://localhost:5173/?seed=4242&room=14`. This only works in `npm run dev`,
never in the published build.

## Test it

```
npm test            # all tests, including the 10,000-room fuzz
npm run typecheck
```

The fuzz test (`tests/fuzz.test.ts`) generates 10,000 rooms across room numbers
1-300 and fails if any room is unfair, if fallbacks exceed 1%, if rooms need
more than 3 attempts on average, or if any mechanic appears in under 20% of
rooms. Set `FUZZ_ROOMS` to change the count. Mutation tests in
`tests/generator.test.ts` break valid rooms on purpose and check that
validation rejects them.

Last run (generator v6): 10,000 rooms, 0 unfair, 0 fallbacks, 1.33 attempts
per room on average, slowest room 47 ms.

Older saves are migrated (schema 1 to 6): the run keeps its room number and
gets a fresh room in the current format.

## Build and deploy

```
npm run build       # outputs dist/
```

`.github/workflows/deploy.yml` publishes `dist/` to GitHub Pages on every push
to `main`, after type checks and tests pass. In the repository settings, set
Pages to "GitHub Actions" as the source.

## Layout

```
src/core/       rng.ts (seeded PRNG), types.ts, play.ts (room rules), state.ts (reducer), markers.ts
src/generator/  generate.ts, solver.ts, params.ts (difficulty table)
src/mechanics/  registry with the version each mechanic was introduced in
src/save/       saveService.ts
src/ui/         App, RoomView, Overlay, ObjectArt, ClueView, theme, styles.css
tests/          fuzz, generator (determinism and mutation), state and save, theme contrast
```

`core`, `generator` and `mechanics` import nothing from `ui`, so they run in
Node for tests.

## Determinism rules

The same seed must give the same room in every browser:

- Never `Math.random()` in generator code; use `stream(roomSeed, name)`.
- Integer-only weighted picks; no `Math.sin`, `exp` or `pow` in the generator.
- Iterate arrays, never object keys. No `localeCompare`.
- Any change to generator output must bump `GENERATOR_VERSION` in
  `src/core/types.ts`. Saves store the current room whole, so a bump never
  changes the room someone is standing in.
