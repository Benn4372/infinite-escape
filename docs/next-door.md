# Next Door

**This gives the whole room away.** Two apartments, one wall between them, and two
neighbors who have never met. Code: `src/nextdoor/`.

**Not on the home screen.** The second version was clearer but still felt messy and forced:
a collection of gadgets, each with a trick of its own, instead of one rule that changes
everything. That is the lesson for other rooms. The code and its tests are kept.

## The idea

A building cut open. The wall between the two apartments is in the middle of the
screen, seen from the side, and everything that goes from one to the other is drawn
going through it, under it or round it. There is a door in that wall. She can see it
from the first moment; the two neighbors cannot, because it was papered over on both
sides. She plays both of them, each with a bag of their own.

The door says what it needs when it is clicked: steam for the paper, a knob on each
side, and both turned at once. The rest of the room is finding those.

## The thread

1. **The nail.** He hammers a very long nail in at his pencil cross, and it comes out
   on her side. She shoves it back, and it leaves a hole.
2. **The light.** One fuse serves both, so only one side has lamps. While his are on,
   his light goes through the hole and lands, blurred, on the flowered wallpaper at
   the far end of her dark room. Her white sheet, hung there, turns it into a picture
   (a camera obscura): his room upside down, with a doorknob on the ledge over his
   front door, where he cannot see it.
3. **The march.** The two shelves are bolted to the same wall. "The Elephants' March"
   shakes hers until the second knob falls off, rolls down the leaning floor and
   comes out under the wall on his side.
4. **The cat.** He has both knobs now, and the floor leans the wrong way. The cat goes
   to whichever radiator is warm, and one pipe feeds both, so the valves decide where
   it goes. He ties a knob to its collar and sends it to her.
5. **The steam.** Her electric kettle stands by the wall. It wants water (the bucket)
   and her lamps on. His side gets the steam once the newspaper is out of the vent.
   The paper comes off on both sides, and his mirror fogs to show an old drawing of
   two people turning both knobs at once.
6. **Both at once.** Each knob springs back. The wool rolls under the wall if the cat
   is out or asleep ("Cradle Song"). He winds it round his knob and hangs his hammer
   on it, and the weight holds the knob round while she turns hers.

Steps 2 to 5 can be done in almost any order.

## Version 2

The first version put the shared wall at the back of both rooms, and a brick wall
between them that meant nothing. A playtest found it unintuitive after the first
puzzle. What changed, and what to keep in mind for other rooms:

- The wall that matters is the wall that is drawn.
- The goal is in sight from the start, and says what it wants.
- Every effect is seen before it has to be used: the light lands on her wall before
  there is a sheet, the cat sits on the warm radiator from the first moment.
- Nothing is solved or picked up by a stray click, and nothing changes without words
  (`tests/nextdoor.test.ts` checks both).
- Gone: the canvas, the piano and the scratched record, the stuffed snake, the fan, the
  signs on the knobs, the second picture, and the wool tied to the record player.

## Fairness

- Nothing can be lost: what the cat takes goes back to the knitting, and whatever is on
  the wrong side can be sent across again.
- `nextStep` in `rules.ts` knows a sure way on from any state, and the hint button uses
  it. The tests wander at random 1,500 times and then follow it out every time.

## Code

- `rules.ts`: the state, every move, every line of text, the hints. `settle` is what
  follows by itself (the cat moves, the light lands, paper peels, the knob falls).
- `scenes.tsx`: both apartments, the wall, and every spot to click.
- `things.tsx`: the neighbors, the knobs, the picture of his room, their bags.
- `def.ts`: what the shared view (`src/ui/SceneGame.tsx`) needs, with `sides` for the two
  bags.
- Changing the room means bumping `NEXT_DOOR_VERSION`: an older saved one starts again.

## Other ideas, not built

- **The Postcard.** One long picture that can be folded, so that two faraway places
  touch. Two pen pals at its two ends.
- **The Dollhouse.** A dollhouse of the very house she is standing in, where things
  change size.
- **The Night Train.** The room moves, and each station can be reached for a minute
  only. Two travelers going opposite ways.
