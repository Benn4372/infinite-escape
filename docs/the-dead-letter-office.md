# The Dead Letter Office

**This gives the whole room away.** A small-town post office in 1912, after closing
time. Code: `src/letters/`.

## The story

Nell and Tom wrote to each other every week for a year. Every one of his letters went
to 4 Elm Street, which the council had renamed Mill Lane, so they came back stamped
"No such street". Every one of hers went to his post office box, which the postmaster
(her father, by the look of it) marked "unclaimed". Each thought the other had stopped
writing. The player came in to post a letter and was locked in for the night.

## The idea

Every puzzle is a trace that writing really leaves behind, read the way it really is
read:

- **A blotter** keeps the ink of whatever was dried on it, back to front. A mirror puts
  it right.
- **A typewriter ribbon** of the one-time kind keeps every letter typed through it, as
  gaps. Light behind it reads them, in order.
- **A renamed street** is still on old envelopes, and on the council's map.
- **Lemon juice** is invisible until it is warmed. A lamp bulb is not warm enough; a
  stove is.

## The route

1. The notice says the spare front door key is in one of the post office boxes, and that
   the postmaster will say which. His typewriter ribbon, held to the desk lamp, holds
   his memo: Box 7, whose renter never came.
2. Box 7 has a combination only its renter knows. His letters may be in the dead letter
   room, whose lock the postmaster changed. His blotter, held to the mirror, says the new
   combination is the old name of the street the council renamed, that letters are no
   longer delivered to. The returned envelope on the notice board and the map both say
   Elm Street: E, L, M.
3. In the dead letter room, at the bottom of Tom's bundle, is a blank letter that smells
   of lemons. Light the office stove with the matches from the lost property box and hold
   the letter to it: "My box at the post office is yours now: Box 7. Its combination is
   our two initials, yours first." N, T.
4. Box 7 holds the spare key, and the front door opens.

Steps 1 and 2 can be done in either order, and the matches can be found at any time.

## Fairness

- Each trace refuses the wrong way of reading it, with the reason: the blotter is still
  back to front against the light, the ribbon's letters are already the right way round
  in a mirror, the lamp is not warm enough for lemon ink.
- `nextStep` in `rules.ts` knows a sure way on from any state, and the hint button uses
  it. `tests/letters.test.ts` wanders at random 1,500 times and then follows it out every
  time, and checks that nothing changes without words.

## Code

- `rules.ts`: the state, every move, every line of text, the hints.
- `scenes.tsx`: the three rooms, their spots to click, and her bag.
- `def.ts`: what the shared view (`src/ui/SceneGame.tsx`) needs.
- Changing the room means bumping `LETTERS_VERSION`: an older saved one starts again.
