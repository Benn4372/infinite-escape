# The Last Act

**This gives the whole theatre away.** One hand-made room: an old theatre, and a
play about two people that was never finished. Code: `src/theatre/`.

## The idea

Whatever is set on this stage is real. Lower the painted harbor and there is a
harbor; work the rain machine in the wings and it rains on it. Three rules
follow, and every puzzle is made of them:

1. **Painted things are real.** Sand from the painted beach fills a sandbag.
   Acorns from the painted forest fill the rain drum. A door painted without a
   handle cannot be opened, until somebody paints one.
2. **The scenery changes; what stands on the boards stays.** Three taped crosses
   are in the same place in every set, so a vine grown in the rain on the
   rooftops still stands there when the forest comes down.
3. **The middle of every place is the trapdoor**: the hollow in the sand, the
   stump, the chimney.

The stage door opens "when the play is over". The two marionettes, a sailor and
a lamplighter, hang from different backdrops, so they can never be on the stage
together.

## The thread

1. **The forest.** Its rope has an empty sandbag. Fill it on the harbor beach.
2. **The rain.** Wind in the forest brings the acorns down; the acorns in the
   rain drum make rain. (The script: "Acorns fall like rain.")
3. **The handle.** Paint one on the lighthouse door with the wet brush from under
   the stage. Inside hangs the little wheel the third rope is missing: the
   rooftops.
4. **His heart.** It is stuck in the chimney. Rain puts the fire out; the oar
   pushes the heart down; the open trapdoor lets it fall under the stage.
5. **The scissors.** In the magpie's nest, above the left-hand cross. The pot of
   blotting paper ("KEEP DRY") grows into a vine when it rains.
6. **Her heart.** Blue silk over the arc lamp makes night. Fireflies, in the cold
   cream jar, light the lighthouse. The script says its light goes out over the
   edge of the stage and finds the one person watching: the mirror on the middle
   cross, turned to the seats, lights the box beside the stage.
7. **The strings.** Each has the other's sign carved in their chest: he takes the
   heart with the lamp, she the one with the anchor. Without a heart they would
   fall if their strings were cut. She comes down only once he is standing on
   her roof; dry the vine with wind and move it to the right-hand cross to reach
   her.
8. **The last act.** The snow globe on the dressing table shows it, and the last page
   of the script (the one page left after cutting) says it: night, and snow. Bare boards,
   blue light, snow. Cut the script up for snow, raise the scenery, and step
   onto the stage. The places were what kept them apart.

Several of these can be done in other orders.

## Fairness

- Nothing can be lost. Whatever falls through the trapdoor lands on the mattress;
  the vine folds up again in the wind.
- `nextStep` in `rules.ts` knows a sure way on from any state, and the hint
  button uses it. `tests/theatre.test.ts` wanders at random 1,500 times and then
  follows it out every time.

## Code

- `rules.ts`: the state, every move, every line of text, the hints. `settle` is
  what happens by itself (acorns fall, fires go out, the vine grows or folds).
- `scenes.tsx`: the rooms, the stage with each backdrop, and every spot to click.
  The seats show the stage as it is at that moment.
- `things.tsx`: the marionettes, the vine, the mirror, the weather, her bag.
- `def.ts`: what the shared view (`src/ui/SceneGame.tsx`) needs.
- Changing the theatre means bumping `THEATRE_VERSION`: an older saved one starts
  again.
