// The Clockmaker's House: one hand-made room on three floors. Parlour and
// Study on the ground floor, a Cellar below the Parlour's trapdoor, an Attic
// above a hatch in the Study ceiling, and a dumbwaiter running in a shaft
// from the Cellar up to the Study. Every puzzle is a different kind; nothing
// is arithmetic.
//
// - Painting: a Parlour painting shows the Study as it once was, strongbox
//   open and the clocks at 4:15. The strongbox has a clock-face lock.
//   Inside: a glass slide with colored rings.
// - Drag marks: pale scratches beside the Study bookcase; it slides aside on
//   a small iron key.
// - Trapdoor: the iron key fits the padlock on the Parlour trapdoor. Down in
//   the Cellar, a tall cupboard holds a folding ladder.
// - Ladder: the hatch in the Study ceiling is out of reach until the ladder
//   stands under it. Up in the Attic, a wall cabinet is screwed shut; the
//   screwdriver is in a Study desk drawer. Inside: a glass slide with pictures.
// - Dumbwaiter: in the Cellar the little lift car sits at the bottom of its
//   shaft behind a grille, something brass inside, out of reach. Upstairs in
//   the Study the winch has a bare spindle; the loose handle on the Parlour
//   stove fits it. Wound up, the car brings the front door key.
// - Slides: held together, the rings sit round the pictures: a boat in red, a
//   bird in green, a fish in blue (a sun sits outside every ring). The front
//   door's picture wheels are set in rings of those colors.
//
// The two keys come by different routes: one hidden, one sent up the lift.
// Nothing planted is always wrong: the Study clock keeps the real time, the
// landscapes are just landscapes, and the attic drawing is a child's sun.
//
// tests/clockmaker.test.ts plays the intended route through the game's rules.

import { MOTIFS } from '../core/markers';
import type { Motif, Room, RoomObject, SlideMark } from '../core/types';

export const HOUSE_TITLE = "The Clockmaker's House";

/** Bump when the house changes: a save of an older house starts it again from the front door. */
export const HOUSE_VERSION = 2;

/** Room number used for the house's wallpaper. */
export const HOUSE_ROOM_NUMBER = 0;

const code = (motifs: Motif[]) => motifs.map((m) => String(MOTIFS.indexOf(m))).join('');

/** Pictures and rings share positions on the two slides. The sun sits outside every ring. */
const SLIDE: SlideMark[] = [
  { x: 0.24, y: 0.34, motif: 'boat', ring: 'red' },
  { x: 0.74, y: 0.28, motif: 'bird', ring: 'green' },
  { x: 0.5, y: 0.72, motif: 'fish', ring: 'blue' },
  { x: 0.84, y: 0.76, motif: 'sun' },
];

function obj(o: Partial<RoomObject> & Pick<RoomObject, 'id' | 'kind' | 'name' | 'areaId' | 'slot'>): RoomObject {
  return { surface: [], searchable: false, parts: 1, hidden: [], ...o };
}

/** Where the two hatches are, in both the areas they join. */
export const CELLAR_HATCH_SLOT = 2;
export const ATTIC_HATCH_SLOT = 5;

export function clockmakerHouse(): Room {
  const objects: RoomObject[] = [
    // Parlour: the front door, the painting of the Study, the stove, the trapdoor (slot 2, in the floor).
    obj({ id: 'exit', kind: 'exit-door', name: 'front door', areaId: 'parlour', slot: 0 }),
    obj({ id: 'p-land', kind: 'painting', name: 'small landscape', areaId: 'parlour', slot: 1, caption: 'A small painting of hills.' }),
    obj({ id: 'p-table', kind: 'workbench', name: 'side table', areaId: 'parlour', slot: 1, searchable: true, parts: 1 }),
    obj({ id: 'p-vase', kind: 'plant', name: 'vase of roses', areaId: 'parlour', slot: 2, searchable: true, parts: 1 }),
    obj({
      id: 'p-scene',
      kind: 'painting',
      name: 'painting of a room',
      areaId: 'parlour',
      slot: 3,
      scene: { areaId: 'study', open: ['s-box'], time: { hour: 4, minute: 15 } },
      caption: 'An oil painting of a room.',
    }),
    obj({ id: 'p-stove', kind: 'specimen-tank', name: 'stove', areaId: 'parlour', slot: 4, searchable: true, parts: 1, loose: [{ type: 'item', id: 'handle' }] }),
    obj({ id: 'p-cabinet', kind: 'cabinet', name: 'cabinet', areaId: 'parlour', slot: 5, container: { contents: [] } }),

    // Study: bookcase, a working clock, desk, strongbox, the dumbwaiter, and the ceiling hatch (slot 5).
    obj({ id: 's-books', kind: 'bookshelf', name: 'bookcase', areaId: 'study', slot: 1, searchable: true, parts: 4, scuff: true, secret: [{ type: 'item', id: 'iron-key' }] }),
    obj({ id: 's-clock', kind: 'clock', name: 'wall clock', areaId: 'study', slot: 2, clockStyle: 'ticking', caption: 'A wall clock, ticking away.' }),
    obj({ id: 's-desk', kind: 'desk', name: 'desk', areaId: 'study', slot: 2, searchable: true, parts: 2, hidden: [{ part: 1, content: { type: 'item', id: 'screwdriver' } }] }),
    obj({
      id: 's-box',
      kind: 'safe',
      name: 'strongbox',
      areaId: 'study',
      slot: 3,
      container: { lockId: 'l-box', contents: [{ type: 'clue', id: 'slide-rings' }] },
      caption: 'A mahogany strongbox. A clock face is set into its lock.',
    }),
    obj({ id: 's-lift', kind: 'dumbwaiter', name: 'dumbwaiter', areaId: 'study', slot: 4, container: { lockId: 'l-lift', contents: [{ type: 'item', id: 'exit-key' }] } }),
    obj({ id: 's-vase', kind: 'plant', name: 'vase of roses', areaId: 'study', slot: 6, searchable: true, parts: 1 }),

    // Cellar: the ladder down from the trapdoor (slot 2), barrels, the bottom of the dumbwaiter shaft.
    obj({ id: 'c-barrel', kind: 'crate', name: 'barrel', areaId: 'cellar', slot: 0, container: { contents: [] } }),
    obj({ id: 'c-cupboard', kind: 'locker', name: 'tall cupboard', areaId: 'cellar', slot: 1, container: { contents: [{ type: 'item', id: 'ladder' }] } }),
    obj({ id: 'c-shaft', kind: 'dumbwaiter', name: 'shaft', areaId: 'cellar', slot: 4, shaftOf: 's-lift' }),
    obj({ id: 'c-barrel2', kind: 'crate', name: 'second barrel', areaId: 'cellar', slot: 4, container: { contents: [] } }),
    obj({ id: 'c-shelf', kind: 'wall-shelf', name: 'wall shelf', areaId: 'cellar', slot: 5 }),
    obj({ id: 'c-box', kind: 'toolbox', name: 'small cupboard', areaId: 'cellar', slot: 5, container: { contents: [] } }),

    // Attic: up through the hatch (slot 5); a screwed-shut cabinet, a child's drawing, old furniture.
    obj({ id: 'a-books', kind: 'bookshelf', name: 'bookcase', areaId: 'attic', slot: 0, searchable: true, parts: 4 }),
    obj({ id: 'a-panel', kind: 'wall-panel', name: 'wall cabinet', areaId: 'attic', slot: 1, container: { lockId: 'l-panel', contents: [{ type: 'clue', id: 'slide-pictures' }] } }),
    obj({ id: 'a-drawing', kind: 'poster', name: "child's drawing", areaId: 'attic', slot: 2, motif: 'sun', caption: "A child's drawing of the sun, pinned to the wall." }),
    obj({ id: 'a-table', kind: 'workbench', name: 'side table', areaId: 'attic', slot: 2, searchable: true, parts: 1 }),
    obj({ id: 'a-files', kind: 'filing-cabinet', name: 'white cabinet', areaId: 'attic', slot: 3, container: { contents: [] } }),
    obj({ id: 'a-land', kind: 'painting', name: 'landscape', areaId: 'attic', slot: 4, caption: 'An old painting of hills, put away up here.' }),
  ];

  return {
    generatorVersion: HOUSE_VERSION,
    runSeed: 0,
    roomNumber: HOUSE_ROOM_NUMBER,
    seed: 0,
    attempts: 1,
    theme: 'lab',
    areas: [
      { id: 'parlour', column: 0, floor: 0, name: 'Parlour', landmark: 'p-scene' },
      { id: 'study', column: 1, floor: 0, name: 'Study', landmark: 's-box' },
      { id: 'cellar', column: 0, floor: -1, name: 'Cellar', landmark: 'c-shaft' },
      { id: 'attic', column: 1, floor: 1, name: 'Attic', landmark: 'a-panel' },
    ],
    connectors: [
      { id: 'c-study', kind: 'walkway', from: 'parlour', to: 'study' },
      { id: 'c-cellar', kind: 'hatch', from: 'parlour', to: 'cellar', slot: CELLAR_HATCH_SLOT, lockId: 'l-trap' },
      { id: 'c-attic', kind: 'hatch', from: 'attic', to: 'study', slot: ATTIC_HATCH_SLOT, lockId: 'l-ladder' },
    ],
    objects,
    props: [],
    locks: [
      // Picture wheels in green, blue and red rings: bird, fish, boat, read from the slides.
      { id: 'l-wheels', kind: 'code', guard: { type: 'exit', objectId: 'exit' }, code: code(['bird', 'fish', 'boat']), scheme: { type: 'picture', motifs: ['bird', 'fish', 'boat'], areaId: 'parlour', rings: ['green', 'blue', 'red'] } },
      { id: 'l-exit-key', kind: 'item', guard: { type: 'exit', objectId: 'exit' }, itemId: 'exit-key', fixture: 'keyhole' },
      // The clock lock reads the painting: 4:15.
      { id: 'l-box', kind: 'code', guard: { type: 'container', objectId: 's-box' }, code: '415', scheme: { type: 'clock', clockId: 'p-scene' } },
      { id: 'l-trap', kind: 'item', guard: { type: 'connector', connectorId: 'c-cellar' }, itemId: 'iron-key', fixture: 'padlock' },
      { id: 'l-ladder', kind: 'item', guard: { type: 'connector', connectorId: 'c-attic' }, itemId: 'ladder', fixture: 'ladder' },
      { id: 'l-lift', kind: 'item', guard: { type: 'container', objectId: 's-lift' }, itemId: 'handle', fixture: 'socket' },
      { id: 'l-panel', kind: 'item', guard: { type: 'container', objectId: 'a-panel' }, itemId: 'screwdriver', fixture: 'screws' },
    ],
    items: [
      { id: 'iron-key', kind: 'key', name: 'small iron key', lockId: 'l-trap' },
      { id: 'exit-key', kind: 'key', name: 'long brass key', lockId: 'l-exit-key' },
      { id: 'handle', kind: 'handle', name: 'brass handle', lockId: 'l-lift' },
      { id: 'screwdriver', kind: 'screwdriver', name: 'screwdriver', lockId: 'l-panel' },
      { id: 'ladder', kind: 'ladder', name: 'folding ladder', lockId: 'l-ladder' },
    ],
    clues: [
      { id: 'slide-pictures', kind: 'slide', layer: 'pictures', marks: SLIDE },
      { id: 'slide-rings', kind: 'slide', layer: 'rings', marks: SLIDE },
    ],
    startArea: 'parlour',
    exitObjectId: 'exit',
    exitLockIds: ['l-wheels', 'l-exit-key'],
    mechanics: ['scene-painting', 'slides', 'secret', 'trapdoor', 'ladder', 'dumbwaiter', 'tool'],
    difficulty: 4,
    fallback: false,
  };
}
