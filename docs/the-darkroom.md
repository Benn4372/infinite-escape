# The Darkroom

**This gives the whole room away.** Three rooms of an old photographer's studio, and
a front door with three locks. Code: `src/darkroom/`.

## The idea

One thing changes everything: the light. A three-way switch in every room sets it for
the whole place at once.

- **White:** what anybody would see.
- **Red:** red paint vanishes. Glass plates and photo paper may only be opened now.
- **Out:** only what shines can be seen, and only what shines is photographed.

Everything does what it really does. Old plates cannot see red. Coffee and washing
soda develop pictures. Old glass negatives were reused as window panes. Enlargers
borrowed the camera's lens. Nothing is a gadget made up for a puzzle.

The couple kept the studio together, and there is no picture of them both, because one
of them was always behind the camera. That is what the last lock is about.

## Into the darkroom

1. The order book: "Two portraits, his and hers, BY MOONLIGHT. Still to be rung up."
2. The price list is painted over in red. By red light: By moonlight, $4.75.
3. 4, 7, 5 on the till opens its drawer: the darkroom key, and the birdie's winding key.
4. The developer has run out. A brown print says they once used "my breakfast and a
   spoon from the tin": the cold coffee from the shop and the washing soda, in the tray.

## The three locks

They can be opened in any order, and their chains share the camera, the knife, the
lens and the light.

- **Four shapes.** The birdie has a tiny lamp in its beak and always flies the same way,
  too fast to follow. A girl's picture shows her dog as a smear, and the notice says the
  plate "sees everything that happens while the shutter is open". Light out, birdie
  wound, lever on LONG: the plate shows one line, a fish, a star, a house and a heart.
- **The key.** A man has freckles in a photograph and none in his miniature: "The plate
  sees what we do not." A picture of the plain white backdrop, in white light, shows a
  drawing of seven floorboards with a heart on the fifth. The thin knife lifts it.
- **The word.** The used plate in the camera is her, in front of broken chalk strokes.
  Now that a negative has been seen, the dark pane in the shop window turns out to be
  him. Cut it out with the knife, screw the camera's lens into the enlarger, and print
  both at once. Together for the first time, the strokes say ELOPE.

## Fairness

- Nothing can be ruined: the wrong light is refused, with the reason. Plates and paper
  never run out, and a picture that did not work says why.
- `nextStep` in `rules.ts` knows a sure way on from any state, and the hint button uses
  it. `tests/darkroom.test.ts` wanders at random 1,500 times and then follows it out every
  time.

## Code

- `rules.ts`: the state, every move, every line of text, the hints. `expose` decides what a
  plate saw from the light, the lever, the birdie and the backdrop.
- `shop.tsx`, `studio.tsx`, `lab.tsx`: one room each, with its spots to click.
- `things.tsx`: the two photographers, every picture, the shapes, her bag. A negative is the
  same drawing as its print, inverted, so they always match.
- `def.tsx`: what the shared view (`src/ui/SceneGame.tsx`) needs.
- Changing the room means bumping `DARKROOM_VERSION`: an older saved one starts again.
