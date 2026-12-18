# Set pieces: puzzles that take thinking, not fetching

Infinite's houses so far are mostly "find X, use it on Y": about 13 locks and
75 actions a house, each step taking seconds of thought. Set pieces replace
that filler with fewer, deeper puzzles built from the three moves she has:

- click something (look closer, act on it)
- tap something she carries (hold it)
- click something in the room while holding it (use it there)

The leap in each one is a use she would not expect (the kettle on a vase), an
effect that shows up somewhere else (a key falls down the chimney into a
fireplace two floors below), or a detail a click brings out (smudges on a
mirror that steam would show). Every click answers with a line that points
somewhere without giving the answer.

## Uses

A **use** is a rule: holding item I and clicking object O does something.

```ts
interface Use {
  id: string;
  item: ItemId;         // what she holds
  target: ObjectId;     // what she clicks
  needs?: string[];     // flags that must already be set (e.g. 'stove-lit')
  sets?: string[];      // flags it sets (art and later uses read them)
  gives?: ItemId[];     // things that go into her bag (the full kettle)
  keep?: boolean;       // she keeps the item (the kettle still has water)
  reveals?: Content[];  // things that show at the target, to be taken
  drops?: { content: Content; to: ObjectId }; // a thing that lands elsewhere (the chimney)
  not?: string;         // what she hears when a need is missing ("The stove is cold.")
}
```

Room state gains `flags` and `usesDone`. Uses only ever add (flags, items,
revealed things), so the solver's greedy pass stays correct: it applies any
use whose item she holds, whose target is in a lit room she can reach, whose
needs are met, and that is not done yet.

Uses join the generator's dependency graph as if they were locks (their ids
live in the same namespace), so the existing placement rules (nothing needed
for a step hidden behind that step) cover them too.

## First pieces

- **Tap and kettle.** An empty kettle somewhere; a tap with no handle. Handle
  on the tap: it runs. Empty kettle on the running tap: a full kettle.
- **The vase.** Something floats far down a narrow-necked vase. Full kettle on
  the vase: it floats up to be taken. The kettle stays full.
- **Steam on the mirror.** Faint smudges on a mirror by a cold stove. Matches on
  the stove: lit. Full kettle on the lit stove: it boils, the mirror steams,
  and a finger drawing shows. The drawing feeds a lock: pictures for the
  picture wheels, arrows for the arrow lock, or numbers for the number pad,
  so a mirror never says which lock it is for.
- **Down the chimney.** Something on the brick ledge inside a chimney breast,
  out of reach. A broom or poker on it: it falls, and lands in the fireplace of
  a room on a lower floor. That fireplace may have its grate shut (a missing
  handle).

The kettle serves the vase and the steam, so finding it never says which.

In v18 the fireplace may be burning: what falls lies glowing among the coals
until the kettle puts the fire out, whichever she does first.

## Longer chains (v18)

- **No item:** a use with no item is done with empty hands (draw the curtain,
  turn the winch). **`with`:** two things in her bag go together.
- **Reactions** (`Room.reactions`) happen by themselves once all their flags are
  set, so a piece with several parts works in any order: the lamp's drawing
  needs `lamp`, `shade` and `dark`.
- **Shared tools** (`toolFor`): matches (stove, lamp), oil (lamp, winch), water
  (vase, stove, fire). Each has one node in the dependency graph that stands
  for "she has it". A thing leaves her bag when no use is left for it.
- **One click, two puzzles:** pulling the curtain cord darkens the room for the
  lamp and gives her the cord for the drain.
- **In plain sight** (`out` on an object): big tools are where they would be
  kept (`HOMES` in `generate.ts`), on furniture or by themselves (`leaning`,
  `lying`). What they are for is the puzzle, not where they are. Give a new tool
  its homes, and a size and base in `OPEN_SIZE` (`pickups.ts`) so it stands
  rather than floats.
- **The plan** (`plan_`): each house prefers a few pieces in a random order; one
  that does not fit makes way for the next. Hiding things in pieces comes
  before any other hiding place, so pieces nest: the matches for the lamp may be
  up the chimney.

## Whole lines (v22)

Fifteen lines, and no two houses in a row made of the same ones. Each ends in
its own way: a drawing for a code lock (`plan_.codes`), something hidden
(`plan_.hides`), or the key to a door (`plan_.doors`). `fresh` in `buildRoom`
puts the ones she has had lately last.

New in the engine:

- `Use.door`: a use on a closed door (the newspaper, the needle). A door with
  such a use still to do has its keyhole blocked (`keyholeBlocked`).
- `Use.gets`: papers that go straight into her bag, read (the warmed page).
- `CodeLock.needs` and `not`: a lock that cannot be worked until something is
  mended (the clock without its pendulum). `sets` and `says`: what follows when
  it is right (night falls), which can set off reactions.
- Shared things are asked for, not made: `sinkFor`, `waterFor`, `stoveFor`,
  `steamFor`, `toolFor` give the house's one, or null if it cannot serve.
- `nearPair` (`state.ts`): what she hears when two things in her bag nearly go
  together.

## Puzzles that share their halves (v20)

A lock's info is split in two, and the halves are kept apart: what to set
(bottles, tiles, books, paintings) and in what order (`orderId`, one string of
flags per house). Because the order is its own find, several locks can use it.
`planPeep` picks one locked door before any lock is made and puts one half of
its lock in the room behind it, where its keyhole looks (`PEEK_SLOTS`); the
door's kind of lock is kept for it (`keptFor`). When adding a lock, give it two
halves from different places; `tests/two-parts.test.ts` fails if one clue is enough.

## Adding a piece

1. Object and item kinds in `types.ts`; art in `Fittings.tsx`; state in
   `houseState` (`artState.ts`); words in `CloseUp.tsx`.
2. A strategy in `generate.ts` that adds its uses, their deps and hints, and
   calls `placedPiece`. Put its name in the `hides` list in `buildRoom`.
3. Near misses in `state.ts`, and a test in `tests/set-pieces.test.ts`.
4. Play houses that have it with `src/dev/playthrough.ts`. The solver knowing
   the way is not enough: in v17 things in the vase and the fireplace could be
   "taken" by the solver but not clicked by her.

## Later pieces

The rug seen from above (built on the keyhole view), the room that is on the
plan but not in the house, the chandelier at two heights, bells rung from room
to room in an order heard nowhere but on the bell board.
