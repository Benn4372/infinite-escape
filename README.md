# Infinite Escape

A browser point-and-click escape room game. Built as a gift; runs entirely in
the browser with no server. The home screen offers two games as picture tiles,
each showing its first screen:

- **The Clockmaker's House**: one hand-made room in three parts, about ten
  minutes.
- **Infinite**: a new, fair, generated room every time you escape.

Each game keeps its own progress in the one save, so switching between them
loses nothing.

Design docs (the source of truth for decisions):

- Technical design doc: https://claude.ai/artifact/FBrcbsyabURQjpZn9dd2T6
- Visual design doc: https://claude.ai/artifact/Pok1NZyUm5dft55JFvKecH

## The Clockmaker's House

`src/levels/clockmaker.ts`. Parlour (start, front door), Study, Workshop. Four
lines of clues meet at the front door, and none of them is arithmetic:

1. A painting in the Parlour shows the Study as it once was: strongbox open,
   both clocks at 4:15. The Study's real clocks (one ticking at 10:05, one
   cracked and stopped at 12:00) are red herrings. The strongbox's clock lock
   opens at 4:15 and holds a glass slide.
2. Drag marks beside the Study bookcase: behind it, an iron key for the
   padlocked cupboard (a screwdriver). A loose handle on the Parlour stove fits
   the bare spindle on the Workshop door.
3. A second glass slide in the Parlour vase. One slide has pictures, the other
   colored rings; held together they lie one on the other in her carried
   things, and
   each picture sits in a ring (the sun sits outside every ring). The front
   door's picture wheels are set in rings of the same colors. Red herring: three
   paintings in a row (boat, sun, bird).
4. Screwdriver on the Workshop wall cabinet (a crowbar), crowbar on the nailed
   barrel (the front door key).

Other herrings: empty drawers and cupboards, a child's drawing of the sun.
`tests/clockmaker.test.ts` plays the intended route through the game's own
rules and checks that the herrings do not open anything.

## Status: milestone 1 (core loop)

Done:

- Seeded generator (`src/generator/generate.ts`, generator v8): the exit door
  carries 3-4 locks, and each heads its own line of clues built by backward
  chaining, so several lines are open at once and converge at (or a few steps
  before) the door. Rooms have 3 to 5 areas joined by walkways, some locked,
  and take 30-50 actions to solve. Size by room number is in
  `src/generator/params.ts`.
- Puzzles never state their method, and none has a number pad. Each lock is a
  mechanism worked by hand (`src/ui/Puzzles.tsx`) that springs open when set
  right:
  - dials: one colored dial per bottle color, showing dots like dice; count
    the bottles of each color in the area
  - clock: a small clock face with winding crowns; set it to the time the
    stopped wall clock shows
  - picture wheels: roll each wheel to a picture; the paintings hung in one
    area, read left to right, give the order (nothing else hangs there)
  - keys: each key's bow has a shape (star, heart, ring...) that matches the
    plate of exactly one lock; you pick which key to try
  - hidden spots: a crooked painting lifts off the wall; furniture with drag
    marks beside it slides aside. Every tell hides something, and nothing is
    hidden without a tell
  - loose parts: an old handle sticking out of one piece of furniture fits the
    bare spindle of a locked cupboard elsewhere
  Each room leaves out one of the three, most likely the one recent rooms
  used, and the exit door mixes at most two puzzles with at most two keyholes,
  so rooms do not repeat one recipe.
  Plus tool locks (screwdriver on a screwed panel, crowbar on a nailed barrel)
  and drawers searched one at a time. Used keys, tools and cards disappear
  once their lock is open. At most two of any furniture per area (shelves for
  bottles aside), and repeats use a different painted variant.
- Looking closer is a zoom, not a pop-up: the room's frame zooms in on what
  she clicked, and clicking a lock zooms in again onto the lock (dials,
  clock, picture wheels, or a keyhole with her keys beside it). Back, Esc or
  clicking the wall steps out one level. Nothing scrolls.
- Close-ups are scenes, not menus: drawers pull out and doors swing open to
  show the inside painted in the piece's own wood or steel, with shelves.
  Anything that looks like it opens does, even when empty, locks are painted to match the furniture, and clues are
  readable only up close. The room view always shows the same state as the
  close-up (open drawers, moved furniture, opened locks). No hover highlight.
- Fairness validation (`src/generator/solver.ts`): a knowledge-aware solver
  that plays through the same `applyAction` as the game, a uniqueness check
  per lock, and a backtracking limit. Failed rooms retry deterministically;
  after 20 failures a simple guaranteed room is used.
- Game reducer (`src/core/state.ts`) and autosave (`src/save/saveService.ts`):
  checksum, backup, one writing tab (Web Locks, with a grace period so a
  reload never blocks itself).
- UI: the game is one 16:10 frame filling the window, with nothing around it
  and nothing to scroll: room view (no map or area names), hands-on close-ups
  (`src/ui/CloseUp.tsx`), and a slim strip of what she carries along the
  bottom of the frame (`src/ui/Inventory.tsx`); clicking a slot holds that
  thing up large. Captions and messages run along the top. Reduced motion and
  text size on the home screen. Phones play best sideways.
- Furniture art from the Glitch set by Tiny Speck (CC0): 18 hand-painted SVGs
  in `public/art/glitch/`, mapped to object kinds in `src/ui/glitchArt.ts`.
  Each piece's drawers, doors and lock spot are defined there once and used by
  both the room view and the close-up. Locks (`src/ui/Locks.tsx`), paintings,
  notice boards and the counting props are drawn in code with matching brass
  and steel gradients. Credits: `src/assets/manifest.json`
  (shown on the home screen).
- Paintings of a room (`src/ui/AreaPicture.tsx`): a painting can show another
  area of the house, drawn with the same art as the room view, with some
  things open and every clock at one time. The same component draws the home
  screen's tiles.
- Dev-only page `artcheck.html` (with `npm run dev`) shows every piece closed
  and opened with its areas outlined, for lining them up with the art.

- Walls and floors (`src/ui/Backdrop.tsx`) are drawn in code, with no image
  files: patterned wallpaper (damask, stripes, trellis or sprigs) with paper
  grain and age stains, wood panelling with raised panels, and plank floors
  with wood grain, all textured with SVG noise filters. Each area of a room
  gets its own scheme.

Not yet (later milestones): gear-assembly locks (find gears, fit them); stairs, ladders, trapdoors and elevators; story mode;
hints; the tutorial room; save codes; sound; themes; offline/Home Screen
support; fonts.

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

Last run (generator v8): 10,000 rooms, 0 unfair, 0 fallbacks, 2.17 attempts
per room on average, slowest room 7 ms.

Older saves are migrated (schema 1 to 8): the run keeps its room number and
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
src/levels/     hand-made rooms (clockmaker.ts)
src/mechanics/  registry with the version each mechanic was introduced in
src/save/       saveService.ts
src/ui/         App (home screen), RoomView, CloseUp, Puzzles, AreaPicture, ObjectArt, ClueView, theme, styles.css
tests/          fuzz, generator (determinism and mutation), state and save, clockmaker, theme contrast
```

`core`, `generator`, `levels` and `mechanics` import nothing from `ui`, so they run in
Node for tests.

## Determinism rules

The same seed must give the same room in every browser:

- Never `Math.random()` in generator code; use `stream(roomSeed, name)`.
- Integer-only weighted picks; no `Math.sin`, `exp` or `pow` in the generator.
- Iterate arrays, never object keys. No `localeCompare`.
- Any change to generator output must bump `GENERATOR_VERSION` in
  `src/core/types.ts`. Saves store the current room whole, so a bump never
  changes the room someone is standing in.
