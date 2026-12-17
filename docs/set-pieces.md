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

## Later pieces

Combining things in her bag (magnet and cord), the chandelier wound to two
heights, the pierced lampshade's shadow, the rug seen from above (built on the
keyhole view), the room that is on the plan but not in the house, and harder
versions of each (longer chains, decoys that work on the wrong thing).
