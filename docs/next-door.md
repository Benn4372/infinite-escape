# Next Door

**This gives the whole room away.** Two apartments back to back, one wall between
them, and two neighbors who have never met. Code: `src/nextdoor/`.

## The idea

Both apartments are on screen at once, and each faces the shared wall from its
own side, so one is the mirror image of the other: what goes through the wall at
`x` on the left comes out at `1600 - x` on the right. She plays both people. Each
has a bag of their own, and can only use what is in it. Three rules follow:

1. **Everything on the wall has two sides**: the nail, the vent, the radiators on
   one pipe, the fuse, and one strip of wallpaper that does not line up.
2. **What one of them does, the other one gets**: light, dark, heat, steam, noise.
3. **Things do not cross by themselves.** The building leans his way, so round
   things roll from her to him under the wall, never back. From him to her there
   is only the cat.

## The thread

1. **The nail.** He hammers a very long nail in at his pencil cross, and it comes
   out above her piano. She pushes it back. It leaves a pinhole.
2. **The wall behind him.** The apartments share one good fuse, so only one side has
   light. With his lit and hers dark, the pinhole throws a picture onto her wet
   sheet: the wall he has behind him, which is never on screen, upside down and back
   to front (a camera obscura). Something shines on top of his wardrobe. Clicked in
   the picture, he turns round and takes it: a knob with a lily.
3. **The cat.** It lies wherever the radiator is hot, and one is only hot when the
   other is shut. It lets nobody tie anything to it unless it is asleep, and
   "Cradle Song" puts it to sleep (the record player needs his light). Tie the knob
   to it, stop the music, and send the heat to her side.
4. **The march.** "The Elephants' March" would shake the knob with the star off her
   shelf, but the record sticks. Her piano stands back to back with the record
   player: one loud chord, and the needle jumps the scratch. The knob falls; move
   the stuffed snake, and it rolls under the wall to him.
5. **The steam.** Her wet sheet on her hot radiator loosens the wallpaper on her
   side. His needs the vent (stuffed with newspaper) and the fan (which needs her
   light). His mirror fogs, and shows an old drawing: a door, with a hand turning
   the knob on each side.
6. **The door.** Behind both strips is one door. Her plate has a lily, his a star:
   each has been keeping the other one's knob. It opens only if both are turned at
   once, and only one can be clicked.
7. **The wall behind her.** The pinhole works the other way round too. His empty
   canvas, hung from the hook in his ceiling, catches her other wall: an armchair,
   and a ball of wool.
8. **Both at once.** The wool rolls under the wall, if no waking cat sees it. He ties
   it to his knob and to the record player. While a record turns, the wool holds
   his knob round, and she turns hers.

Most of these can be done in other orders, and the fuse, the valves, the records,
the sheet, the cat and the pinhole are each needed more than once.

## Fairness

- Nothing can be lost: whatever the cat spoils goes back to the basket, and whatever
  is on the wrong side can be sent across again.
- `nextStep` in `rules.ts` knows a sure way on from any state, and the hint button
  uses it. `tests/nextdoor.test.ts` wanders at random 1,500 times and then follows
  it out every time.

## Code

- `rules.ts`: the state, every move, every line of text, the hints. `settle` is what
  follows by itself (the cat moves, steam rises, the knob falls).
- `scenes.tsx`: both apartments, and every spot to click. `mirror` turns a place on
  her side into the same place on his; `inPicture` turns a place on a wall behind
  into where it shows on the sheet or the canvas.
- `things.tsx`: the neighbors, the knobs, the two walls behind, their bags.
- `def.ts`: what the shared view (`src/ui/SceneGame.tsx`) needs, with `sides` for the
  two bags.
- Changing the room means bumping `NEXT_DOOR_VERSION`: an older saved one starts
  again.

## Other ideas, not built

- **The Postcard.** One long picture that can be folded, so that two faraway places
  touch. Two pen pals at its two ends.
- **The Dollhouse.** A dollhouse of the very house she is standing in, where things
  change size.
- **The Night Train.** The room moves, and each station can be reached for a minute
  only. Two travelers going opposite ways.
