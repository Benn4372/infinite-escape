# Rooms for Two

A collection of hand-made, point-and-click escape rooms for the browser, built as
a gift; it runs entirely in the browser with no server. Every room has a couple
in it, kept apart, and every one is meant to be solved together. The home screen
shows the rooms as picture tiles, each showing its first screen:

- **The Clockmaker's House**: one hand-made house of four rooms, with one long
  puzzle running through it.
- **The Last Act**: a hand-made old theatre, where whatever is set on the stage
  is real.
- **The Darkroom**: a hand-made photographer's studio, with three locks on the
  front door and a light switch that changes everything.
- **The Dead Letter Office**: a post office after closing time, where every
  puzzle is a trace that writing really leaves behind.

The site used to be called Infinite Escape, after its generated rooms. Those are
set aside for now (`SHOW_INFINITE` in `src/ui/App.tsx`), along with Next Door
(`OFFERED`); their code, tests and saved progress are all kept, and the save keys
still carry the old name so that nobody loses a game. The repository and its web
address keep the old name too.

Each game keeps its own progress in the one save, so switching between them
loses nothing.

Design docs (the source of truth for decisions):

- Technical design doc: https://claude.ai/artifact/FBrcbsyabURQjpZn9dd2T6
- Visual design doc: https://claude.ai/artifact/Pok1NZyUm5dft55JFvKecH

## The Clockmaker's House

`src/house/`. Remade from scratch (version 3). The great clock in the hall does
not tell the hour, it sets it: light, shadows, flowers, the cat and the clock's
weight all follow its hand. What she does at one hour shows at every later one,
and never earlier. Everything in the house belongs to one thread, and most
things are used more than once, for something else each time.

It has rules of its own (`rules.ts`), apart from the generated rooms, because
those have no hours. [docs/clockmakers-house.md](docs/clockmakers-house.md)
explains the design and the whole route (it gives everything away).
`tests/house.test.ts` plays the route, checks the rules about time, and wanders
at random 1,500 times to check that the hints always lead out. Changing the
house means bumping `HOUSE_VERSION`, so an older saved house starts again.

## The Last Act

`src/theatre/`. An old theatre and a play about two marionettes whose last act was
never written. Painted scenery is a real place while it hangs over the stage, the
weather machines in the wings make real weather, and whatever stands on the
boards stays there when the scenery changes.
[docs/the-last-act.md](docs/the-last-act.md) explains the design and the whole
route (it gives everything away); `tests/theatre.test.ts` checks it.

## The Dead Letter Office

`src/letters/`. A small-town post office in 1912, after closing time, and a year of
letters between two people that were all returned to sender. Every puzzle is a real
trace that writing leaves: a blotter keeps notes back to front, a typewriter ribbon
keeps whatever was typed, a renamed street is still on old envelopes, and lemon juice
shows only when warmed. [docs/the-dead-letter-office.md](docs/the-dead-letter-office.md)
explains the design and the whole route (it gives everything away);
`tests/letters.test.ts` checks it.

## The Darkroom

`src/darkroom/`. Three rooms of an old photographer's studio. The light is white,
red or out, everywhere at once, and what can be seen, opened or photographed
depends on it. [docs/the-darkroom.md](docs/the-darkroom.md) explains the design and
the whole route (it gives everything away); `tests/darkroom.test.ts` checks it.

## Next Door (not on the home screen)

Two playtests went badly, so it is no longer offered (`OFFERED` in
`src/ui/App.tsx`). The code and its tests are kept.

`src/nextdoor/`. Two apartments with one wall between them, both on screen at
once, and two neighbors who have never met. She plays both. There is a papered-over
door in the wall, and what one does with the light, the heat, the noise or the steam
reaches the other. Reworked after a playtest (version 2).
[docs/next-door.md](docs/next-door.md) explains the design and the whole route (it
gives everything away); `tests/nextdoor.test.ts` checks it.

## How the hand-made rooms are played

All of them are played in `src/ui/SceneGame.tsx` (camera, captions, bag,
ending). A room describes itself in a `SceneDef`: its rules, its picture, its
spots and its ending. To add one: write its folder, its `SceneDef`, and a line
each in `HAND_MADE` (`src/core/state.ts`) and `SCENES` (`src/ui/App.tsx`).

## Status

Done:

- Seeded generator (`src/generator/generate.ts`, generator v22): each room is a
  whole house. Areas grow off one another side by side (doors) and above and
  below (hatches: a trapdoor in the floor above, a hatch in the ceiling
  below), from a cellar one floor down to an attic two floors up. Houses come
  out as long corridors, towers, or spread both ways, and some
  loop back on themselves. Since v18 a house is built around a few long set
  pieces instead of many small locks: 5 or 6 areas, about 8 locks and five pieces.
  Since v19 every house is that hard from room 1; nothing warms up
  (`src/generator/params.ts`). The exit door carries 3 locks,
  at least one of them set from a drawing made of steam or light, and each
  heads its own line of clues built by backward chaining. A trapdoor
  is padlocked from above; a hatch in a ceiling needs the house's one folding
  ladder brought to it. Only doors that are the sole way through get locks,
  and every locked door must have something she needs behind it.
- Puzzles never state their method, and none needs arithmetic.
  Each lock is a mechanism worked by hand (`src/ui/Puzzles.tsx`) that springs
  open when set right, and no house has two locks of the same kind. So that
  seeing a kind of lock never tells her the recipe, most kinds can be fed in
  more than one way. Since v20 every lock takes at least two finds, and none
  can be read straight off one clue:

  | Lock | Set from |
  |---|---|
  | bare dials (dots like dice) | how many bottles of each color stand in the lock's room, **or** the dots on four small colored tiles found around the house; **and** the order, from the flags |
  | picture wheels | four paintings in colored frames, **and** the flags; **or** two glass slides laid together; **or** a drawing in steam or light |
  | number pad | the numbers on four books bound in color, **and** the flags; **or** numbers under red scribbles, **and** a red lens; **or** a drawing in steam or light |
  | color wheels | two glass slides laid together (the ring around each wheel's picture) |
  | clock face (tap or drag the hands) | two stopped clocks in different rooms: one has lost its minute hand, the other its hour hand |
  | arrow lock | a drawing in steam or light |
  | valves | the colored valves on a board, **and** a drawing of the pipes behind it |
  | piano (v13; two octaves from v15) | its clean keys among the dusty ones (which keys), and a page of sheet music found elsewhere (in what order). The sheet is real music on a treble staff: the ledger line below is middle C, the piano's leftmost key, and the keyboard runs two octaves up from there, so a musician can read the notes straight off and anyone else can match low notes to the left clean keys. The piano's top lid opens on what it hides |

  **The flags** are one string of four colored flags somewhere in the house, and
  a lock that goes by them shows no colors, only a small string of flags
  stamped on it. The same flags often serve two locks. The colored things never
  already stand in the flags' order.

  **Keyholes:** every closed door has one to look through. In about three
  houses in four, one door needs what only its own keyhole shows (the flags, or
  one of the clocks, on the far wall), so she cannot open it without looking.
  The other keyholes
  are just keyholes: they show the room beyond, or darkness.

  Other mechanisms:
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
    Everything in the dark room waits on it. About two houses in five.
  - water: a stone basin of murky water with something glinting at the
    bottom, too deep to reach. A board of colored valves, usually in another
    room, drains it when the valves are turned in the order the water runs
    through them. The pipes are boxed in, and a drawing of them is hidden
    elsewhere. A wrong order gurgles and the valves spin back. About
    three houses in four.
- Set pieces (v17, made longer and the heart of each house in v18;
  `src/ui/Household.tsx`, `src/ui/Fittings.tsx`, design in
  `docs/set-pieces.md`): the leap is an unexpected use or an effect somewhere
  else, not a key for a lock. She clicks with something in hand, clicks with
  empty hands, or holds one thing and clicks another in her bag to put them
  together. Big tools are in plain sight and serve several pieces, so
  finding one never says what it is for; a thing leaves her bag only once
  nothing in the house needs it any more:
  - water: an empty kettle, and a sink whose tap has often lost its handle. The
    kettle of water serves the vase, the stove and the fire.
  - the vase: something floats far down a narrow neck. Pour water in.
  - steam on the mirror: light the stove, boil the kettle, and a finger drawing
    shows in the steam.
  - light on the wall: a standing lamp with a dry wick and no shade. Oil it,
    light it, hood it with a lampshade somebody pricked full of holes, and draw
    the curtains, in any order, and a drawing hangs on the wall.
  - down the chimney: knock a thing off a ledge with a broom and it falls to the
    fireplace below, often into a burning fire that has to be put out.
  - the drain: metal glints far down. The cord that draws the curtains comes
    away in her hand; tied to a magnet it makes a line to fish with. (The same
    click darkens the room for the lamp.)
  - the chandelier: something hangs among the crystals, out of reach. The winch
    in the room above lets it down, once the rust is oiled.
  - the murky basin with its valves, and the piano (below), count as pieces too.
  Drawings (steam or light) are pictures, arrows or numbers, for the picture
  wheels, the arrow lock or the number pad. Sensible things that do not work say
  why (the magnet alone does not reach; the cord alone has nothing to catch with).
- Whole lines (v22, `src/ui/Makings.tsx`): each is a chain of its own, from the
  first odd thing found to what it finally opens:
  - cast a key: a bar of soap has a key pressed into it. Put a pewter spoon in a
    ladle, melt it on the stove, pour it into the print, cool it in the sink.
  - the clockwork mouse: through a keyhole she sees the door's own key on the
    floor of the locked room. Wind the mouse, put a magnet on its nose, send it
    in at the mouse hole, and it brings the key out.
  - the key on the wrong side: a keyhole is black, because the key is in it from
    the other side. Slide a newspaper under the door, push the key out with a
    knitting needle, and pull the newspaper back.
  - nightfall: hang the pendulum in the tall clock, set it to the hour the moon
    rises (a page from an almanac), and it is night outside every window. Then
    the telescope, with its eyepiece back, shows a drawing between the stars.
  - the blank letter: steam lifts its wax seal; the page inside is empty until it
    is warmed over the stove.
  - the unfinished painting: mix red, yellow and blue to paint it in the colors
    of a stained-glass window in another room.
  - the counterweight: stop the hole in a bucket with candle wax, hang it on the
    rope of an iron shutter, and fill it until the shutter goes up.
  A house has two lines that end in a drawing (steam, light, letter or night),
  three others, and sometimes one at a door. They are picked from fifteen, and
  those in her last three houses come last, so a house shares about a fifth of
  its lines with the one before it.
- Nothing is there only to be checked (v19). If furniture opens, there is
  something in it; the rest says at a glance that it is empty. There are no
  plain rugs or paintings to lift, every room has something that matters, and a
  room usually has one or two things to open or look behind.
- Loose things are where they would be kept (v21): the kettle on the stove, a
  broom leaning on the wall, the ladder lying along the floor, the oil can and
  the lampshade on a table or a shelf, the matches on a table, a mantelpiece or
  in a drawer (and never anywhere wet). Small things are mostly put away: about
  two drawers or shelves a house have something in them. Everything is drawn
  resting on what it stands on (`src/ui/pickups.ts`).
- Hiding places, each kind at most once per house except the first:
  - a crooked painting lifts off the wall; furniture with drag marks slides
    aside
  - a rug with one corner turned up rolls back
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
  Locks are painted to match the furniture, and clues are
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

Not yet (later milestones): more set pieces (a rug whose pattern only reads
from above, a room on the plan that is not in the house; bells rung from room to room);
houses that take an hour or more; story mode; the tutorial room; save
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
more than 3 attempts on average, or if any set piece appears in under 15% of
rooms (any other puzzle in under 1%). It takes a few minutes. `tests/house-layouts.test.ts` checks floors,
hatches, the front door's place and each new puzzle; `tests/hints.test.ts`
asks for a hint before every step of whole playthroughs, generated and the
house. Set `FUZZ_ROOMS` to change the count. Mutation tests in
`tests/generator.test.ts` break valid rooms on purpose and check that
validation rejects them. `tests/set-pieces.test.ts` tries the pieces in every
order, `tests/two-parts.test.ts` checks that no lock can be read off one clue and
that the keyhole is needed, `tests/lines.test.ts` plays each whole line and checks that neighbouring houses
differ, and `tests/clickable.test.ts` checks that everything there is to take has
a spot to click.

To see a hand-made room played to the end with real clicks, run this in the
browser's console on the home screen (`src/dev/playScene.ts`; `'house'`,
`'theatre'`, `'darkroom'` or `'letters'`):

```js
await (await import('/src/dev/playScene.ts')).playScene('theatre')
```

To see a generated house played to the end with real, hit-tested clicks, run this in the
console of the dev server's home page. It returns only the houses it could not
finish, and why (`src/dev/playthrough.ts`):

```
await (await import('/src/dev/playthrough.ts')).playAll([[1, 1], [2, 8], [3, 20]], console.log)
```

Last run (generator v22): 10,000 rooms, 0 unfair, 0 fallbacks, 1.09 attempts per
room on average, slowest room 139 ms. 74% have a door that needs its own
keyhole. The four lines that end in a drawing are in 50% of houses each; the
others are in 17-50% (piano 50%, valves 49%, painting 48%, chandelier 40%,
counterweight 36%, key on the wrong side 36%, mouse 27%, vase 20%, chimney 20%,
drain 20%, cast key 17%).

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
src/generator/  generate.ts, solver.ts, params.ts (how big and hard a house is)
src/house/      the Clockmaker's House: rules, scenes, things
src/theatre/    the Last Act: rules, scenes, things
src/darkroom/   the Darkroom: rules, a file for each room, things
src/letters/    the Dead Letter Office: rules, scenes
src/nextdoor/   Next Door: rules, scenes, things
src/mechanics/  registry with the version each mechanic was introduced in
src/save/       saveService.ts
src/ui/         App (home screen), RoomView, CloseUp, Puzzles, HintButton, Papers (photo, plan), AreaPicture, ObjectArt, ClueView, theme, styles.css
tests/          fuzz, generator (determinism and mutation), house-layouts, hints, state and save, house, theatre, darkroom, letters, nextdoor, camera, theme contrast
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
