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

`src/levels/clockmaker.ts`. One house on three floors: Parlour (start, front
door) and Study on the ground floor, a Cellar under a trapdoor in the Parlour
floor, an Attic above a hatch in the Study ceiling, and a dumbwaiter whose
shaft runs from the Cellar up to the Study. Every puzzle in it is a different
kind, none is arithmetic, and the two keys are reached by different routes:

- **Painting:** a Parlour painting shows the Study as it once was, strongbox
  open and the clocks at 4:15. The strongbox's clock lock opens at 4:15 (a
  glass slide with colored rings).
- **Drag marks:** scratches beside the Study bookcase; it slides aside on the
  small iron key.
- **Trapdoor:** the iron key opens the padlocked trapdoor. In the Cellar a tall
  cupboard holds a folding ladder.
- **Ladder:** the Study ceiling hatch is out of reach until the ladder stands
  under it. In the Attic, a wall cabinet is screwed shut (the screwdriver is
  in a Study desk drawer): a glass slide with pictures.
- **Dumbwaiter:** from the Cellar the lift car can be seen at the bottom of its
  shaft, behind a grille, something brass inside. Upstairs the winch has a
  bare spindle; the loose handle on the Parlour stove fits it. Wound up, the
  car brings the front door key.
- **Slides:** held together, each picture sits in a ring (boat in red, bird in
  green, fish in blue, a sun outside them all). The front door's picture
  wheels sit in rings of those colors.

Red herrings are quiet: nothing planted is always wrong. The Study clock just
keeps the real time, the landscapes are only landscapes, and the attic has a
child's drawing of a sun. `tests/clockmaker.test.ts` plays the route through the
game's rules, checks no kind of puzzle repeats and the keys come by different
routes, and that the locked floors stay shut until opened. Changing the house
means bumping `HOUSE_VERSION`, so an older saved house starts again.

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
  - clock: a clock face; tap or drag on it to point a hand (near the rim the
    long hand, nearer the middle the short one), or step them with the
    crowns; set it to the time the stopped wall clock shows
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
- Looking closer is a camera move into the room itself (`src/ui/motion.tsx`,
  `src/ui/CloseUp.tsx`): over about 0.85 s the view flies in a straight line
  onto what she clicked, zooming evenly as it goes, so a painting's
  close-up is all wall, a trapdoor's is floor, and neighbours show at the
  edges. The close-up only adds targets on top of the room. Clicking a puzzle
  lock opens its panel over the view (dials, clock, picture wheels). Back,
  Esc or clicking elsewhere glides back out one level. Nothing scrolls.
- Locks show themselves opening, then what they held moves: a padlock drops
  away, a key slides in and turns, screws spin out, nails pop, a handle winds,
  a puzzle lock flashes. Then cupboard doors swing open, lids lift, drawers
  slide out, furniture slides aside, a trapdoor lid flips up, a ladder rises
  into place, and the front door swings open onto daylight before the escape
  screen. Reduced motion turns all of this off.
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
- UI: the game is one frame filling the window, with nothing around it and
  nothing to scroll: the room (16:10) on top and, under it, a band of what she
  carries (`src/ui/Inventory.tsx`). Tap an item to take it in hand, then tap a
  lock to try it; nothing applies itself. Notes and slides are held up large.
  Captions run along the top of the room. The home screen is just the two game
  tiles. Phones play best sideways.
- Between floors (`src/ui/Passages.tsx`): hatches are a connector kind, drawn
  as a trapdoor in the floor above and a hatch in the ceiling below with a
  ladder (fixed, or one she brings: a `ladder` lock). The room slides up or
  down when she climbs. A dumbwaiter is a container opened by its winch, with
  the bottom of its shaft (`shaftOf`) showing the car until it is wound up.
  The generator does not use these yet.
- Furniture art from the Glitch set by Tiny Speck (CC0): 18 hand-painted SVGs
  in `public/art/glitch/`, mapped to object kinds in `src/ui/glitchArt.ts`.
  Each piece's drawers, doors and lock spot are defined there once and used by
  both the room view and the close-up. Locks (`src/ui/Locks.tsx`), paintings,
  notice boards and the counting props are drawn in code with matching brass
  and steel gradients. Credits: `src/assets/manifest.json`
  (the art is CC0, so no on-screen credit is required).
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
