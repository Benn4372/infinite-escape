// The Clockmaker's House: one hand-made room in three parts (Parlour, Study,
// Workshop). Four lines of clues meet at the exit door. Nothing in it is
// arithmetic: every step is noticing something or putting two things together.
//
// 1. A painting in the Parlour shows the Study, with the strongbox open and
//    the clocks at 4:15. The Study's real clocks (10:05 ticking, 12:00
//    cracked) are red herrings. The strongbox's clock lock opens at 4:15 and
//    holds a glass slide.
// 2. Drag marks beside the Study bookcase: behind it, a small iron key, which
//    opens the padlocked cupboard (a screwdriver). A loose handle on the
//    Parlour stove fits the bare spindle on the Workshop door.
// 3. A second glass slide in the Parlour vase. One slide has pictures, the
//    other colored rings; laid together, a boat sits in a red ring, a bird in
//    a green one and a fish in a blue one (a sun sits outside every ring). The
//    exit's picture wheels are set in rings of those colors.
//    Red herring: three paintings in a row in the Parlour, boat, sun, bird.
// 4. The screwdriver opens the screwed-shut wall cabinet in the Workshop (a
//    crowbar); the crowbar opens the nailed barrel (the exit key).
//
// The walkthrough in tests/clockmaker.test.ts plays it through the same rules
// as the game.

import { MOTIFS } from '../core/markers';
import type { Motif, Room, RoomObject, SlideMark } from '../core/types';

export const HOUSE_TITLE = "The Clockmaker's House";

/** Room number used for the house's wallpaper: Parlour damask, Study stripes, Workshop trellis. */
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

export function clockmakerHouse(): Room {
  const objects: RoomObject[] = [
    // Parlour: the way out, the painting of the Study, and a row of three pictures.
    obj({ id: 'exit', kind: 'exit-door', name: 'front door', areaId: 'parlour', slot: 0 }),
    obj({ id: 'p-boat', kind: 'painting', name: 'painting of a boat', areaId: 'parlour', slot: 1, motif: 'boat', caption: 'A small painting of a boat.' }),
    obj({ id: 'p-table', kind: 'workbench', name: 'side table', areaId: 'parlour', slot: 1, searchable: true, parts: 1 }),
    obj({ id: 'p-sun', kind: 'painting', name: 'painting of the sun', areaId: 'parlour', slot: 2, motif: 'sun', caption: 'A small painting of the sun.' }),
    obj({
      id: 'p-vase',
      kind: 'plant',
      name: 'vase of roses',
      areaId: 'parlour',
      slot: 2,
      searchable: true,
      parts: 1,
      hidden: [{ part: 0, content: { type: 'clue', id: 'slide-pictures' } }],
    }),
    obj({ id: 'p-bird', kind: 'painting', name: 'painting of a bird', areaId: 'parlour', slot: 3, motif: 'bird', caption: 'A small painting of a bird.' }),
    obj({
      id: 'p-stove',
      kind: 'specimen-tank',
      name: 'stove',
      areaId: 'parlour',
      slot: 4,
      searchable: true,
      parts: 1,
      loose: [{ type: 'item', id: 'handle' }],
    }),
    obj({
      id: 'p-scene',
      kind: 'painting',
      name: 'painting of a room',
      areaId: 'parlour',
      slot: 5,
      scene: { areaId: 'study', open: ['s-box'], time: { hour: 4, minute: 15 } },
      caption: 'An oil painting of a room. Someone painted it with great care.',
    }),
    obj({ id: 'p-cabinet', kind: 'cabinet', name: 'cabinet', areaId: 'parlour', slot: 5, container: { contents: [] } }),

    // Study: the strongbox with a clock-face lock, two clocks that lie, and a bookcase that slides.
    obj({ id: 's-books', kind: 'bookshelf', name: 'bookcase', areaId: 'study', slot: 1, searchable: true, parts: 4, scuff: true, secret: [{ type: 'item', id: 'iron-key' }] }),
    obj({ id: 's-tick', kind: 'clock', name: 'ticking clock', areaId: 'study', slot: 2, surface: ['t-tick'], clockStyle: 'ticking', caption: 'A wall clock, ticking away.' }),
    obj({ id: 's-desk', kind: 'desk', name: 'desk', areaId: 'study', slot: 2, searchable: true, parts: 2 }),
    obj({ id: 's-crack', kind: 'clock', name: 'cracked clock', areaId: 'study', slot: 3, surface: ['t-crack'], clockStyle: 'cracked', caption: 'A wall clock behind cracked glass. It has stopped.' }),
    obj({
      id: 's-box',
      kind: 'safe',
      name: 'strongbox',
      areaId: 'study',
      slot: 3,
      container: { lockId: 'l-box', contents: [{ type: 'clue', id: 'slide-rings' }] },
      caption: 'A mahogany strongbox. A clock face is set into its lock.',
    }),
    obj({ id: 's-cupboard', kind: 'toolbox', name: 'small cupboard', areaId: 'study', slot: 4, container: { lockId: 'l-cupboard', contents: [{ type: 'item', id: 'screwdriver' }] } }),
    obj({ id: 's-vase', kind: 'plant', name: 'vase of roses', areaId: 'study', slot: 5, searchable: true, parts: 1 }),

    // Workshop: tools behind screws and nails, a child's drawing, empty cupboards.
    obj({ id: 'w-panel', kind: 'wall-panel', name: 'wall cabinet', areaId: 'workshop', slot: 2, container: { lockId: 'l-panel', contents: [{ type: 'item', id: 'crowbar' }] } }),
    obj({ id: 'w-table', kind: 'workbench', name: 'side table', areaId: 'workshop', slot: 2, searchable: true, parts: 1 }),
    obj({ id: 'w-drawing', kind: 'poster', name: "child's drawing", areaId: 'workshop', slot: 3, motif: 'sun', caption: "A child's drawing of the sun, pinned to the wall." }),
    obj({ id: 'w-barrel', kind: 'crate', name: 'barrel', areaId: 'workshop', slot: 3, container: { lockId: 'l-barrel', contents: [{ type: 'item', id: 'exit-key' }] } }),
    obj({ id: 'w-locker', kind: 'locker', name: 'tall cabinet', areaId: 'workshop', slot: 4, container: { contents: [] } }),
    obj({ id: 'w-shelf', kind: 'wall-shelf', name: 'wall shelf', areaId: 'workshop', slot: 5 }),
    obj({ id: 'w-files', kind: 'filing-cabinet', name: 'white cabinet', areaId: 'workshop', slot: 5, container: { contents: [] } }),
  ];

  return {
    generatorVersion: 0,
    runSeed: 0,
    roomNumber: HOUSE_ROOM_NUMBER,
    seed: 0,
    attempts: 1,
    theme: 'lab',
    areas: [
      { id: 'parlour', column: 0, floor: 0, name: 'Parlour', landmark: 'p-scene' },
      { id: 'study', column: 1, floor: 0, name: 'Study', landmark: 's-box' },
      { id: 'workshop', column: 2, floor: 0, name: 'Workshop', landmark: 'w-barrel' },
    ],
    connectors: [
      { id: 'c-study', kind: 'walkway', from: 'parlour', to: 'study' },
      { id: 'c-workshop', kind: 'walkway', from: 'study', to: 'workshop', lockId: 'l-workshop' },
    ],
    objects,
    props: [],
    locks: [
      // Picture wheels in green, blue and red rings: bird, fish, boat. Read from the slides, not the paintings.
      { id: 'l-wheels', kind: 'code', guard: { type: 'exit', objectId: 'exit' }, code: code(['bird', 'fish', 'boat']), scheme: { type: 'picture', motifs: ['bird', 'fish', 'boat'], areaId: 'parlour', rings: ['green', 'blue', 'red'] } },
      { id: 'l-exit-key', kind: 'item', guard: { type: 'exit', objectId: 'exit' }, itemId: 'exit-key', fixture: 'keyhole' },
      // The clock lock reads the painting, not the clocks: 4:15.
      { id: 'l-box', kind: 'code', guard: { type: 'container', objectId: 's-box' }, code: '415', scheme: { type: 'clock', clockId: 'p-scene' } },
      { id: 'l-cupboard', kind: 'item', guard: { type: 'container', objectId: 's-cupboard' }, itemId: 'iron-key', fixture: 'padlock' },
      { id: 'l-workshop', kind: 'item', guard: { type: 'connector', connectorId: 'c-workshop' }, itemId: 'handle', fixture: 'socket' },
      { id: 'l-panel', kind: 'item', guard: { type: 'container', objectId: 'w-panel' }, itemId: 'screwdriver', fixture: 'screws' },
      { id: 'l-barrel', kind: 'item', guard: { type: 'container', objectId: 'w-barrel' }, itemId: 'crowbar', fixture: 'nails' },
    ],
    items: [
      { id: 'iron-key', kind: 'key', name: 'small iron key', lockId: 'l-cupboard' },
      { id: 'exit-key', kind: 'key', name: 'long brass key', lockId: 'l-exit-key' },
      { id: 'handle', kind: 'handle', name: 'brass door handle', lockId: 'l-workshop' },
      { id: 'screwdriver', kind: 'screwdriver', name: 'screwdriver', lockId: 'l-panel' },
      { id: 'crowbar', kind: 'crowbar', name: 'crowbar', lockId: 'l-barrel' },
    ],
    clues: [
      { id: 't-tick', kind: 'time', hour: 10, minute: 5 },
      { id: 't-crack', kind: 'time', hour: 12, minute: 0 },
      { id: 'slide-pictures', kind: 'slide', layer: 'pictures', marks: SLIDE },
      { id: 'slide-rings', kind: 'slide', layer: 'rings', marks: SLIDE },
    ],
    startArea: 'parlour',
    exitObjectId: 'exit',
    exitLockIds: ['l-wheels', 'l-exit-key'],
    mechanics: ['scene-painting', 'slides', 'secret', 'tool', 'key'],
    difficulty: 3,
    fallback: false,
  };
}
