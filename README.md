# Infinite Escape

A browser point-and-click escape room game. Built as a gift; runs entirely in
the browser with no server. The home screen offers two games as picture tiles,
each showing its first screen:

- **The Clockmaker's House**: one hand-made room in three parts, about ten
  minutes.
- **Infinite**: a new, fair, generated house every time you escape, spread
  over two to four floors.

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

## Status

Done:

- Seeded generator (`src/generator/generate.ts`, generator v17): each room is a
  whole house. Areas grow off one another side by side (doors) and above and
  below (hatches: a trapdoor in the floor above, a hatch in the ceiling
  below), from a cellar one floor down to an attic two floors up. Houses come
  out as long corridors, towers, or spread both ways, and from room 2 on some
  loop back on themselves. Rooms 1-3 have 6-7 areas and about 13 locks
  (about a quarter longer than before v12), rising to 9 areas and about 14
  locks from room 26 (`src/generator/params.ts`). The exit door carries 3-4 locks, and each
  heads its own line of clues built by backward chaining, so several lines are
  open at once and converge at (or a few steps before) the door. A trapdoor
  is padlocked from above; a hatch in a ceiling needs the house's one folding
  ladder brought to it. Only doors that are the sole way through get locks,
  and every locked door must have something she needs behind it.
- Puzzles never state their method, and none needs arithmetic.
  Each lock is a mechanism worked by hand (`src/ui/Puzzles.tsx`) that springs
  open when set right, and no house has two locks of the same kind. So that
  seeing a kind of lock (or a kind of clue) never tells her the recipe, every
  kind of lock can be fed by more than one kind of clue, and some clues feed
  more than one kind of lock (generator v11):

  | Lock | Set from |
  |---|---|
  | colored dials (dots like dice) | counting the bottles of each color in the lock's room, **or** small colored tiles with dots, found in different places |
  | picture wheels | the paintings in one room, left to right, **or** the two glass slides laid together (the picture in each wheel's ring color) |
  | color wheels | the one shelf with one bottle of each color, left to right, **or** the glass slides (the ring around each wheel's picture) |
  | clock face (tap or drag the hands) | a stopped wall clock, **or** a painting of a room showing a clock (the real clock there just ticks), **or** a stopped clock in a room behind a locked door, read through its keyhole (v16). Every closed door has a keyhole to look through, so a keyhole is never a clue in itself |
  | arrow lock | footprints through the dust (every step turns; up is towards the back wall), **or** a dotted route on the plan of the house (up and down a floor) |
  | number pad (four numbers, v13) | numbers written in blue under thick red scribbles on a poster, which only show through a red glass lens hidden elsewhere (hold the lens, then tap the poster up close), **or** the volume numbers of the four books sticking out of a shelf, left to right |
  | piano (v13; two octaves from v15) | its clean keys among the dusty ones (which keys), and a page of sheet music found elsewhere (in what order). The sheet is real music on a treble staff: the ledger line below is middle C, the piano's leftmost key, and the keyboard runs two octaves up from there, so a musician can read the notes straight off and anyone else can match low notes to the left clean keys. The piano's top lid opens on what it hides |

  One clue can serve two locks: the same glass slides can set both the
  picture wheels and the color wheels; the same bottles can be counted and
  read in a row; the painting of a room can show both the time and a piece of
  furniture moved; the plan can carry both a route and an X. And bottles can
  mean nothing: other rooms may have a shelf of bottles that is no puzzle
  (never one of each color in a row, so it never looks like the answer).
  - gear box: a gear train on the wall with empty pegs; its gears are hidden
    in different places around the house, and the little drawer under it
    springs open once the last one is fitted
  - keys: keys differ only in look (long, small, bent...); she tries them,
    and each fits exactly one lock. No shapes to match
- The house's own systems (generator v12), each worked in one room and felt
  in another (`src/ui/Systems.tsx`):
  - power: a side room with one way in can be pitch dark. She can walk in,
    but sees only shapes by the doorway and can touch nothing ("the power
    must be off"). A steel fuse box elsewhere has one empty fuse holder; the
    fuse is hidden somewhere in the house, and fitting it lights the room.
    Everything in the dark room waits on it. About two houses in three.
  - water: a stone basin of murky water with something glinting at the
    bottom, too deep to reach. A board of colored valves, usually in another
    room, drains it when the valves are turned in the order the water runs
    through them. Either the pipe winds across the board from valve to valve
    (never in reading order), or the pipes are boxed in and a drawing of them
    is hidden elsewhere. A wrong order gurgles and the valves spin back. About
    nine houses in ten, nearly half of them boxed in.
- Set pieces (generator v17, `src/ui/Household.tsx`, design in
  `docs/set-pieces.md`): puzzles worked by holding something and clicking
  something else, where the leap is an unexpected use or an effect somewhere
  else, not a key for a lock:
  - water: an empty kettle somewhere, and a stone sink whose tap may have lost
    its handle (the handle is elsewhere). Filled at the tap, the kettle of
    water serves both the vase and the stove, so finding it never says which.
  - the vase: something floats far down a narrow-necked vase. Pour the kettle
    in and it bobs up to be taken.
  - steam on the mirror: a mirror with faint smudges, by a cold stove. Light
    the stove (the matches are elsewhere), boil the kettle on it, and a finger
    drawing shows in the steam: pictures for the picture wheels, arrows for
    the arrow lock, or numbers for the number pad.
  - down the chimney: something lies on the ledge inside a chimney breast,
    out of reach. Knock it off with a broom and it falls down the chimney to
    the fireplace of the room right below, a floor or more down.
  Each house carries a few of these in place of filler: about 11 locks
  instead of 13, with the uses counted as steps of their own.
- Hiding places, each kind at most once per house except the first:
  - a crooked painting lifts off the wall; furniture with drag marks slides
    aside
  - a rug with one corner turned up rolls back (plain rugs lie flat and hide
    nothing)
  - a torn photograph in three pieces, found in different places: together
    they show one room with one thing circled. The tears never cut the
    circle, so it is whole on exactly one piece; the other two show which
    room it is. Held up, the pieces she has so far sit in place, with empty
    torn outlines where pieces are still missing
  - a painting of a room in the house that differs from the real room in one
    thing: a piece of furniture slid aside, or a painting lifted
  - a dumbwaiter: a key in its car, wound up by a winch whose handle is
    missing (it is loose on some furniture elsewhere); from the floor below,
    the key can be seen through the shaft's grille
  - a folded plan of the whole house, every room in place but none named,
    with an X over one loose floorboard
  - the bottom of the murky basin, drained by the valves
  Every tell hides something, and nothing is hidden without one.
- Plus loose parts (an old handle that fits a bare spindle), tool locks
  (screwdriver on a screwed panel, crowbar on a nailed barrel) and drawers
  searched one at a time. Used keys, tools and gears disappear once their lock
  is open. At most two of any furniture per area (shelves for bottles aside),
  and repeats use a different painted variant.
- Hints (`src/core/hints.ts`, the Hint button by the timer): at any moment,
  the next useful thing to do, in three taps: a nudge, then where, then
  exactly what (for a puzzle lock, the answer). The hint comes from the
  fairness solver playing on from exactly where she is, so it never points at
  something she cannot do yet, and it says where things stand ("the white
  cabinet on the left") so two alike are never confused. Works in the house
  too.
- Looking closer is a camera move into the room itself (`src/ui/motion.tsx`,
  `src/ui/CloseUp.tsx`): over about 0.85 s the view flies in a straight line
  onto what she clicked, zooming evenly as it goes, so a painting's
  close-up is all wall, a trapdoor's is floor, and neighbours show at the
  edges. The close-up only adds targets on top of the room. Clicking a puzzle
  lock opens its panel over the view (dials, clock, picture wheels, arrows,
  the valve board, a number pad, the piano's keys). Back,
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
  that plays through the same `applyAction` as the game (it only looks under
  a hiding place once it knows of it), a uniqueness check per lock, a limit
  on walking back and forth, and a check that blocking any locked door makes
  the house impossible. Failed rooms retry deterministically; after 20
  failures a simple guaranteed room is used.
- Game reducer (`src/core/state.ts`) and autosave (`src/save/saveService.ts`):
  checksum, backup, one writing tab (Web Locks, with a grace period so a
  reload never blocks itself).
- UI: the game is one frame filling the window, with nothing around it and
  nothing to scroll: the room (16:10) on top and, under it, a band of what she
  carries (`src/ui/Inventory.tsx`). Tap an item to take it in hand, then tap a
  lock to try it; nothing applies itself. Notes, slides, the torn photo
  (pieces laid where they belong) and the house plan are held up large.
  Captions run along the top of the room. The home screen is just the two game
  tiles. Phones play best sideways.
- Between floors (`src/ui/Passages.tsx`): hatches are a connector kind, drawn
  as a trapdoor in the floor above and a hatch in the ceiling below with a
  ladder (fixed, or one she brings: a `ladder` lock). The room slides up or
  down when she climbs. A dumbwaiter is a container opened by its winch, with
  the bottom of its shaft (`shaftOf`) showing the car until it is wound up.
  The generator uses both kinds of hatch and the dumbwaiter.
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

Not yet (later milestones): more set pieces, so houses stop repeating and
some take far longer to work out: combining things in her bag (a magnet on a
cord to fish something out), a chandelier wound down to two heights, a
pierced lampshade's shadow on the wall, a rug whose pattern only reads from
above, a room on the plan that is not in the house (behind a bookcase), and
harder versions of each (longer chains, things that work on the wrong
thing); story mode; the tutorial room; save
codes; sound; offline/Home Screen support; fonts.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:5173.

For puzzle testing, the dev server can jump straight to any room:
`http://localhost:5173/?seed=4242&room=14`. Add `&area=a3` to start in that
area, and `&carry` to be handed every torn photo piece, plan, tile, slide and
pipe drawing and sheet music. This
only works in `npm run dev`, never in the published build.

## Test it

```
npm test            # all tests, including the 10,000-room fuzz
npm run typecheck
```

The fuzz test (`tests/fuzz.test.ts`) generates 10,000 rooms across room numbers
1-300 and fails if any room is unfair, if fallbacks exceed 1%, if rooms need
more than 3 attempts on average, or if any mechanic appears in under 20% of
rooms. It takes a few minutes. `tests/house-layouts.test.ts` checks floors,
hatches, the front door's place and each new puzzle; `tests/hints.test.ts`
asks for a hint before every step of whole playthroughs, generated and the
house. Set `FUZZ_ROOMS` to change the count. Mutation tests in
`tests/generator.test.ts` break valid rooms on purpose and check that
validation rejects them.

Last run (generator v17): 10,000 rooms, no unfair rooms, under 1% fallbacks
and under 3 attempts per room. In a 300-house sample, the water chain was in
87% of houses, the vase in 66%, the chimney in 59% and the steamed mirror in
51%. The clock read through a keyhole appears in
about 12-15% of houses: it needs a door that is already locked when its clock
is placed. (Generator v13 measured each way of feeding a lock at 37-49% of
rooms, the piano at 80%, the dark room at 68% and the valves at 80%.)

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
src/core/       rng.ts (seeded PRNG), types.ts, play.ts (room rules), state.ts (reducer), hints.ts, markers.ts
src/generator/  generate.ts, solver.ts, params.ts (difficulty table)
src/levels/     hand-made rooms (clockmaker.ts)
src/mechanics/  registry with the version each mechanic was introduced in
src/save/       saveService.ts
src/ui/         App (home screen), RoomView, CloseUp, Puzzles, HintButton, Papers (photo, plan), AreaPicture, ObjectArt, ClueView, theme, styles.css
tests/          fuzz, generator (determinism and mutation), house-layouts, hints, state and save, clockmaker, camera, theme contrast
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
