# The Clockmaker's House

**This gives the whole house away.** One hand-made house, four rooms, one long
thread. Code: `src/house/`.

## The idea

The great clock in the hall does not tell the hour, it sets it. The whole house
is at whatever hour its hand points to: midnight, morning, noon or evening. Two
rules follow, and every puzzle is made of them:

1. **What is done at one hour shows at every later hour, never at an earlier
   one.** The day starts at midnight, so midnight is the first hour, not the last.
2. **What she carries goes with her**, from any hour to any other.

The front door has no keyhole. Its two bolts are drawn by the clock's two
figures: the bride comes out at noon, the groom at midnight, so the door can
never open. It only will if both are out at once.

## The thread

1. **The hand.** The clock has a bare square pin. In the winter garden a stone
   boy holds a drawn bow. Press the finger that holds the string: the brass
   arrow flies into the hall and sticks in the wedding painting. It has a square
   hole through it. It is the clock's hand.
2. **The flowers.** A cabinet in the workshop has four enamel flowers round a
   brass middle: left, top, right, bottom, as sunrise, sun, sunset and moon
   stand on the clock. Each is the flower that is open in the bed at that hour
   (blue trumpet, red poppy, yellow primrose, white moonflower). The first three
   open the glass door: a lens. All four open a drawer: turpentine and a rag.
3. **The noon gun.** The cat sleeps on something round and silver, and hates
   noise. The sundial has a little cannon that the noon sun fires through a
   lens. Powder (the horn in the workshop) and lens must be there by noon. The
   cat goes up the clock, and leaves its dish: a silver moon, for the hollow at
   the bottom of the dial. Now there is a midnight.
4. **The weight.** The attic hatch wants something that pulls all day. Tie the
   clock's weight to its ring with the stone boy's bowstring, at noon: by evening
   the weight has sunk and the hatch is down.
5. **The shadow.** In the attic the evening sun throws three hanging scraps onto
   a paneled wall. Turned right, they are a woman reaching out, her fingertip on
   one panel. Behind it is a candle much too heavy for wax.
6. **The whole day.** "It takes all of one." The bride is inside. Only a candle
   lit at midnight burns right down by evening, and there is no fire at midnight:
   light the lantern with the lens in the noon sun, and carry noon's fire back.
7. **The wedding.** Put her on her rail at noon. They still never meet. Under the
   blue paint of the wedding picture (the turpentine takes it off) is the day
   they did: an eclipse. Take the moon out of its hollow and put it over the sun.
   (Clicking the moon turns the hand to it; clicking it again picks it up. The
   tab on its rim picks it up straight away.)

Steps 2-3 and 4-5 can be done in either order; 6 needs both. The painting
explains step 7 but is not needed for it. Trying the eclipse early works, and
shows the groom waiting beside an empty rail.

## Fairness

- Nothing can be lost or shut in. Everything put down can be picked up again at
  the hour it was put there; a candle lit too late can be blown out at the hour
  it was lit.
- `nextStep` in `rules.ts` knows a sure way on from any state. The hint button
  uses it. `tests/house.test.ts` wanders at random 1,500 times and then follows
  it out every time.
- A lit lantern will also fire the cannon, at any hour. That is allowed.

## Code

- `rules.ts`: the state, every move, every line of text, the hints. No drawing.
  `since` holds the hour from which something done shows; `put` the hour a
  thing was put where it is.
- `scenes.tsx`: the four rooms at every hour, and `placesIn`, every spot to click.
- `things.tsx`: flowers, the cat, the figures, the candle, the painting, her bag.
- `def.tsx`: what the shared view (`src/ui/SceneGame.tsx`) needs: camera, captions,
  bag and ending are there.
- Changing the house means bumping `HOUSE_VERSION`: an older saved house starts again.
