// Next Door: its rules.
//
// A building cut open: two apartments, and in the middle the one wall between
// them, seen from the side. There is a door in that wall. She can see it from
// the first moment; the two neighbors cannot, because it was papered over on
// both sides. She plays both of them, and everything that goes from one to the
// other goes visibly through the wall, under it, or round it.
//
// docs/next-door.md tells the whole route (it gives everything away).

export const NEXT_DOOR_TITLE = 'Next Door';
/** Change this when the room changes: one saved before then starts again. */
export const NEXT_DOOR_VERSION = 2;

export type Side = 'hers' | 'his';
export type Thing = 'hammer' | 'nail' | 'sheet' | 'kettle' | 'wool' | 'ledge-knob' | 'shelf-knob';
/** Where a thing is. 'hers' and 'his' are their bags; 'start' is where it was found. */
export type Place = 'start' | Side | 'line' | 'floor-his' | 'cat' | 'wall' | 'door-hers' | 'door-his' | 'knob' | 'gone';
export type Flag = 'nail-in' | 'hole' | 'vent' | 'full' | 'loose-hers' | 'loose-his' | 'peeled-hers' | 'peeled-his';
export type Music = 'off' | 'lullaby' | 'march';

export type Spot =
  | 'fuse'
  // Her side
  | 'hall-hers' | 'point' | 'line' | 'smudge' | 'sheet' | 'sheet-face' | 'in-sheet' | 'laundry' | 'bucket' | 'kettle' | 'shelf' | 'door-hers' | 'radiator-hers' | 'valve-hers' | 'cat-hers' | 'vent-hers' | 'knitting' | 'her'
  // His side
  | 'hall-his' | 'ledge' | 'cross' | 'picture' | 'toolbox' | 'player' | 'lullaby' | 'march' | 'door-his' | 'radiator-his' | 'valve-his' | 'cat-his' | 'vent-his' | 'mirror' | 'fallen' | 'him';

export type Move = { type: 'use'; spot: Spot; item?: Thing } | { type: 'join'; a: Thing; b: Thing };
export type Effect = 'no' | 'empty' | 'won' | 'change';

export interface NextDoorState {
  version: number;
  room: 'both';
  /** Whose lamps are on. The two apartments share one fuse. */
  power: Side;
  /** The radiator valves. One pipe feeds both. */
  valves: Record<Side, boolean>;
  music: Music;
  /** The kettle is switched on. */
  kettle: boolean;
  cat: Side | 'hall';
  /** Everything either of them is carrying, oldest first; `at` says whose it is. */
  bag: Thing[];
  at: Partial<Record<Thing, Place>>;
  flags: Flag[];
  won: boolean;
}

export interface Result {
  state: NextDoorState;
  say: string | null;
  fx?: Effect;
}

export const THING_NAMES: Record<Thing, string> = {
  hammer: 'hammer',
  nail: 'very long nail',
  sheet: 'white sheet',
  kettle: 'empty kettle',
  wool: 'ball of wool',
  'ledge-knob': 'doorknob with a ribbon',
  'shelf-knob': 'doorknob',
};
export const thingName = (s: NextDoorState, t: Thing): string => (t === 'kettle' && has(s, 'full') ? 'full kettle' : THING_NAMES[t]);

export function newNextDoor(): NextDoorState {
  return { version: NEXT_DOOR_VERSION, room: 'both', power: 'his', valves: { hers: true, his: false }, music: 'off', kettle: false, cat: 'hers', bag: [], at: {}, flags: [], won: false };
}

const KNOBS: Thing[] = ['ledge-knob', 'shelf-knob'];
export const isKnob = (t: Thing | undefined): t is Thing => t === 'ledge-knob' || t === 'shelf-knob';
export const has = (s: NextDoorState, f: Flag): boolean => s.flags.includes(f);
export const where = (s: NextDoorState, t: Thing): Place => s.at[t] ?? 'start';
export const sideOf = (s: NextDoorState, t: Thing): Side | null => {
  const p = where(s, t);
  return p === 'hers' || p === 'his' ? p : null;
};
export const other = (x: Side): Side => (x === 'hers' ? 'his' : 'hers');
/** One pipe, so a radiator is only really hot when the other one is shut. */
export const hot = (s: NextDoorState, x: Side): boolean => s.valves[x] && !s.valves[other(x)];
/** The record player is electric. */
export const playing = (s: NextDoorState): Music => (s.power === 'his' ? s.music : 'off');
export const asleep = (s: NextDoorState): boolean => playing(s) === 'lullaby' && s.cat !== 'hall';
/** So is the kettle. */
export const boiling = (s: NextDoorState): boolean => s.kettle && has(s, 'full') && where(s, 'kettle') === 'start' && s.power === 'hers';
/** His light comes through the hole and lands on the far side of her dark room. */
export const beam = (s: NextDoorState): boolean => has(s, 'hole') && s.power === 'his';
/** On something plain and white it makes a picture. */
export const sheetPicture = (s: NextDoorState): boolean => beam(s) && where(s, 'sheet') === 'line';
export const knobOn = (s: NextDoorState, x: Side): Thing | undefined => KNOBS.find((t) => where(s, t) === `door-${x}`);
/** The hammer hangs from his knob on the wool, and its weight holds the knob round. */
export const heldRound = (s: NextDoorState): boolean => where(s, 'wool') === 'knob' && where(s, 'hammer') === 'knob';
export const fallen = (s: NextDoorState): Thing | undefined => (['shelf-knob', 'ledge-knob', 'wool'] as Thing[]).find((t) => where(s, t) === 'floor-his');
export const catLoad = (s: NextDoorState): Thing | undefined => KNOBS.find((t) => where(s, t) === 'cat');

const flag = (s: NextDoorState, ...fs: Flag[]): NextDoorState => ({ ...s, flags: [...s.flags, ...fs.filter((f) => !s.flags.includes(f))] });
const put = (s: NextDoorState, t: Thing, p: Place): NextDoorState => {
  const rest = s.bag.filter((x) => x !== t);
  return { ...s, at: { ...s.at, [t]: p }, bag: p === 'hers' || p === 'his' ? [...rest, t] : rest };
};
const no = (s: NextDoorState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: NextDoorState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: NextDoorState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** What follows by itself, always with words for it: nothing happens unseen. */
function settle(before: NextDoorState, res: Result): Result {
  let { state: s, say, fx } = res;
  if (s === before || s.won) return res;
  const more: string[] = [];
  const warm: Side | 'hall' = hot(s, 'hers') ? 'hers' : hot(s, 'his') ? 'his' : 'hall';
  if (!asleep(s) && s.cat !== warm) {
    s = { ...s, cat: warm };
    const load = catLoad(s);
    const carrying = load ? ' The doorknob goes with it, swinging from its collar.' : '';
    more.push(
      warm === 'hall'
        ? `The cat gets up, looks for somewhere warmer, and goes out by the cat flap.${carrying}`
        : `The cat goes out by one cat flap, round by the hallway, and in by the other, and lies down on ${warm === 'hers' ? 'her' : 'his'} radiator, where it is warm now.${carrying}`,
    );
  }
  if (beam(s) && !beam(before)) more.push(where(s, 'sheet') === 'line' ? 'His lamplight comes through the little hole in the wall, and on her white sheet a picture appears.' : 'His lamplight comes through the little hole in the wall, across her dark room, and lands on the flowered wallpaper at the far end. Colors are swimming in it.');
  if (boiling(s) && !has(s, 'loose-hers')) {
    s = flag(s, 'loose-hers');
    more.push('The kettle boils, and steam rolls up the wall beside it. On her side the old wallpaper over the door goes soft, and starts to peel.');
  }
  if (boiling(s) && !has(s, 'loose-his')) {
    if (has(s, 'vent')) {
      s = flag(s, 'loose-his');
      more.push('Steam pours through the open vent in the wall and down the other side. There, too, the wallpaper over the door begins to peel.');
    } else if (!boiling(before)) more.push('Steam pushes at the vent, high in the wall, and comes back. It is stuffed with newspaper.');
  }
  // Its work done, the kettle stops, and the steam no longer hides the door.
  if (s.kettle && has(s, 'peeled-hers') && has(s, 'peeled-his')) {
    s = { ...s, kettle: false };
    more.push('The kettle clicks off, and the steam clears.');
  }
  if (playing(s) === 'march' && where(s, 'shelf-knob') === 'start') {
    s = put(s, 'shelf-knob', 'floor-his');
    more.push('Her shelf shakes with it, because it is screwed to the same wall. The doorknob on it walks to the edge and drops. The floor leans his way. The knob rolls along it, through the gap under the wall, and out by his feet.');
  }
  return { state: s, say: [say, ...more].filter(Boolean).join(' ') || null, fx };
}

/** Plays one move. A move that cannot be made changes nothing. */
export function play(s: NextDoorState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  if (m.type === 'join') return join(s, m.a, m.b);
  const side = SIDE_OF[m.spot];
  if (m.item && (!sideOf(s, m.item) || (side && sideOf(s, m.item) !== side))) return { state: s, say: null };
  return settle(s, use(s, m.spot, m.item));
}

function join(s: NextDoorState, a: Thing, b: Thing): Result {
  if (a === b || !sideOf(s, a) || sideOf(s, a) !== sideOf(s, b)) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  const lines: Record<string, string> = {
    'hammer+nail': 'Nail, hammer. Now all he needs is the place he marked on the wall.',
    'hammer+wool': 'Tied to the wool, the hammer hangs and turns. It would make a good weight, if the other end were on something.',
    'kettle+wool': 'She is not going to boil her knitting.',
    'ledge-knob+shelf-knob': 'Two old doorknobs, exactly alike. A pair. They come off the two sides of one door.',
  };
  return no(s, lines[pair] ?? null);
}

/** Whose spot it is. The fuse box goes right through the wall, and belongs to both. */
export const SIDE_OF: Record<Spot, Side | null> = {
  fuse: null,
  'hall-hers': 'hers', point: 'hers', line: 'hers', smudge: 'hers', sheet: 'hers', 'sheet-face': 'hers', laundry: 'hers', bucket: 'hers', kettle: 'hers', shelf: 'hers', 'door-hers': 'hers', 'radiator-hers': 'hers', 'valve-hers': 'hers', 'cat-hers': 'hers', 'vent-hers': 'hers', knitting: 'hers', her: 'hers',
  // Her sheet shows his room: to touch what is in the picture is to have him reach for it.
  'in-sheet': 'his',
  'hall-his': 'his', ledge: 'his', cross: 'his', picture: 'his', toolbox: 'his', player: 'his', lullaby: 'his', march: 'his', 'door-his': 'his', 'radiator-his': 'his', 'valve-his': 'his', 'cat-his': 'his', 'vent-his': 'his', mirror: 'his', fallen: 'his', him: 'his',
};

const DARK = (x: Side) => `While ${x === 'hers' ? 'her' : 'his'} lamps are out, nothing electric works on ${x === 'hers' ? 'her' : 'his'} side.`;

function use(s: NextDoorState, spot: Spot, item?: Thing): Result {
  switch (spot) {
    case 'fuse': {
      if (item) return tried(s, item, 'the fuse box');
      const power = other(s.power);
      return ok({ ...s, power }, power === 'his' ? 'Clunk. Her lamps go out and his come on. There is one good fuse for the two apartments, and the lever can only point one way.' : 'Clunk. His lamps go out and hers come on. There is one good fuse for the two apartments, and the lever can only point one way.', 'change');
    }
    case 'hall-hers':
    case 'hall-his':
      if (item) return tried(s, item, 'the front door');
      return no(s, spot === 'hall-hers' ? 'Her front door. A week of rain has swollen the wood, and it will not move. Only the cat still gets in and out.' : 'His front door. A week of rain has swollen the wood, and it will not move. He has put his shoulder to it. Now he has a shoulder.');
    case 'valve-hers':
    case 'valve-his':
      return valve(s, spot === 'valve-hers' ? 'hers' : 'his', item);
    case 'radiator-hers':
    case 'radiator-his': {
      const x: Side = spot === 'radiator-hers' ? 'hers' : 'his';
      if (item) return tried(s, item, 'the radiator');
      return no(s, hot(s, x) ? 'Nice and hot.' : s.valves[x] ? 'Barely warm. One pipe feeds both apartments, and there is never enough for two.' : 'Stone cold. Its valve is shut.');
    }
    case 'cat-hers':
    case 'cat-his':
      return cat(s, spot === 'cat-hers' ? 'hers' : 'his', item);
    case 'door-hers':
    case 'door-his':
      return door(s, spot === 'door-hers' ? 'hers' : 'his', item);

    // ---- Her side ----
    case 'her':
      if (item) return tried(s, item, 'herself');
      return no(s, has(s, 'peeled-hers') ? 'A door! All this time there has been a door.' : 'She has lived here for two years. She knows him by his records, and by the hammering. She has never thought of knocking.');
    case 'point':
      if (has(s, 'hole')) return item ? tried(s, item, 'the hole') : no(s, 'A tiny round hole, right through the wall.');
      if (!has(s, 'nail-in')) return no(s, 'Plain wall. On the other side somebody is always about to hang something.');
      if (item) return tried(s, item, 'the point of the nail');
      return ok(flag(s, 'hole'), 'The point of a nail is sticking out of her wall. She puts a book against it and shoves. It slides back through, and tinkles on the floor next door. It leaves a tiny round hole, right through the wall.', 'change');
    case 'smudge':
      if (item === 'sheet') return hang(s);
      if (item) return tried(s, item, 'the wallpaper');
      return no(s, 'The light from the hole makes a picture here, she is almost sure of it: there is a patch of red, and something shining. But it is lost among the flowers on the wallpaper. If this were only plain and white.');
    case 'line':
      if (where(s, 'sheet') === 'line') return { state: s, say: null };
      if (item === 'sheet') return hang(s);
      if (item) return tried(s, item, 'the clothesline');
      return no(s, 'A clothesline, right across the far end of her room. There is nothing on it.');
    case 'laundry':
      if (where(s, 'sheet') !== 'start') return empty(s, 'An empty laundry basket.');
      if (item) return tried(s, item, 'the laundry basket');
      return ok(put(s, 'sheet', 'hers'), 'She takes the clean sheet out of the laundry basket. It is big, plain and white, and still needs hanging up.');
    case 'sheet':
      if (where(s, 'sheet') !== 'line') return { state: s, say: null };
      if (item) return tried(s, item, 'the sheet');
      return ok(put(s, 'sheet', 'hers'), 'She takes the sheet down.');
    case 'sheet-face':
      if (where(s, 'sheet') !== 'line') return { state: s, say: null };
      if (item) return tried(s, item, 'the sheet');
      if (!sheetPicture(s)) return no(s, 'A plain white sheet.');
      return no(s, where(s, 'ledge-knob') === 'start' ? 'It is his room, upside down: the red front door, the ledge above it. From in here you can see what is lying on that ledge. He has never been able to.' : 'His room, upside down, with nothing on the ledge now.');
    case 'bucket':
      if (item === 'kettle') return has(s, 'full') ? no(s, 'It is full.') : ok(flag(s, 'full'), 'She fills the kettle with rainwater from the bucket.');
      if (item) return tried(s, item, 'the bucket');
      return no(s, 'A bucket, catching the rain that comes through her ceiling. It is nearly full.');
    case 'kettle':
      return kettle(s, item);
    case 'shelf':
      if (item) return tried(s, item, 'the shelf');
      return no(s, where(s, 'shelf-knob') === 'start' ? 'Her shelf, too high to reach: a china dog, a glass bird, and an old doorknob right at the edge. It is screwed to the same wall as his shelf. Whenever he plays something loud, everything on it creeps a little nearer to the edge.' : 'A china dog and a glass bird, both looking down at where the doorknob went.');
    case 'vent-hers':
      if (item) return tried(s, item, 'the vent');
      return no(s, has(s, 'vent') ? 'A vent, right through the wall. She can smell his coffee.' : 'A vent, right through the wall. It ought to let the air through, but the other end is stuffed with newspaper.');
    case 'knitting':
      if (where(s, 'wool') !== 'start') return empty(s, 'Needles, half a sock, and no wool.');
      if (item) return tried(s, item, 'the knitting');
      return ok(put(s, 'wool', 'hers'), 'She takes the ball of wool out of her knitting. It is good strong wool.');

    // ---- His side ----
    case 'him':
      if (item) return tried(s, item, 'himself');
      return no(s, has(s, 'peeled-his') ? 'A door. He has been trying to hang a picture next to a door.' : 'He moved in a year ago, and he still has not hung his picture. He knows her by the smell of her toast.');
    case 'picture':
      if (item) return tried(s, item, 'the picture');
      return no(s, 'His picture, leaning where it has leaned for a year. He has marked the place for it on the wall with a pencil cross.');
    case 'toolbox':
      if (where(s, 'hammer') !== 'start') return empty(s, 'Screws, half a candle, a tape measure. Nothing else he needs.');
      if (item) return tried(s, item, 'the toolbox');
      return ok(put(put(s, 'hammer', 'his'), 'nail', 'his'), 'A heavy hammer, and one nail. It is a ridiculous nail, longer than the wall is thick. It is the only one he has.');
    case 'cross':
      return cross(s, item);
    case 'ledge':
    case 'in-sheet':
      if (spot === 'in-sheet' && !sheetPicture(s)) return { state: s, say: null };
      if (where(s, 'ledge-knob') !== 'start') return spot === 'ledge' ? empty(s, 'A dusty ledge, with nothing on it.') : { state: s, say: null };
      if (item) return tried(s, item, 'the ledge');
      if (!sheetPicture(s)) return no(s, 'A deep ledge over his front door, far above his head. There could be anything up there. From here nobody can see.');
      return ok(put(s, 'ledge-knob', 'his'), 'He gets on a chair, and feels along the ledge over his door, just where the picture shows it. An old brass doorknob, with a ribbon on it. Someone must have put it there on purpose.');
    case 'player':
      if (item) return tried(s, item, 'the record player');
      if (s.music !== 'off') return ok({ ...s, music: 'off' }, 'He lifts the needle off.', 'change');
      return no(s, 'A record player on his shelf, which is screwed to the same wall as hers. There are two records in the crate under it.');
    case 'lullaby':
    case 'march':
      if (item) return tried(s, item, 'the record');
      if (s.music === spot) return ok({ ...s, music: 'off' }, 'He lifts the needle off.', 'change');
      if (s.power === 'hers') return empty(s, `He puts the record on, and it does not turn. ${DARK('his')}`);
      if (spot === 'lullaby') return ok({ ...s, music: 'lullaby' }, `He plays “Cradle Song”, very softly. The wall hardly hums.${s.cat !== 'hall' ? ' On the radiator the cat yawns, and is fast asleep.' : ''}`, 'change');
      return ok({ ...s, music: 'march' }, 'He plays “The Elephants’ March”, as it should be played. The wall goes boom, boom, boom.', 'change');
    case 'vent-his':
      if (has(s, 'vent')) return item ? tried(s, item, 'the vent') : no(s, 'A vent, right through the wall. He can smell her laundry.');
      if (item) return tried(s, item, 'the newspaper');
      return ok(flag(s, 'vent'), 'He pulls the old newspaper out of the vent. Now you can see straight through, from one side to the other.', 'change');
    case 'mirror':
      if (item) return tried(s, item, 'the mirror');
      return no(s, has(s, 'loose-his') ? 'The steam has brought up an old drawing on the glass, made by somebody’s finger: a wall with a door in it, and a person on each side, each turning a knob. Both at once.' : 'A mirror. He looks like somebody who has been indoors for a week.');
    case 'fallen': {
      const t = fallen(s);
      if (!t) return { state: s, say: null };
      return ok(put(s, t, 'his'), t === 'wool' ? 'He picks up the ball of wool. Somebody next door seems to be sending him things.' : 'He picks up the old doorknob that rolled in under the wall.');
    }
  }
}

function hang(s: NextDoorState): Result {
  const next = put(s, 'sheet', 'line');
  return ok(next, sheetPicture(next) ? 'She hangs the sheet across the end of the room, right in the light. The smudge of colors pulls itself together into a picture. It is his room, and it is upside down.' : 'She hangs the sheet across the far end of the room, flat and white.', 'change');
}

function valve(s: NextDoorState, x: Side, item?: Thing): Result {
  if (item) return tried(s, item, 'the valve');
  const next = { ...s, valves: { ...s.valves, [x]: !s.valves[x] } };
  const turned = `${x === 'hers' ? 'She' : 'He'} turns the valve ${next.valves[x] ? 'open' : 'shut'}.`;
  if (hot(next, 'hers')) return ok(next, `${turned} Now all the heat in the pipe comes out on her side.`, 'change');
  if (hot(next, 'his')) return ok(next, `${turned} Now all the heat in the pipe comes out on his side.`, 'change');
  return ok(next, next.valves.hers ? `${turned} The heat is shared between them, and neither radiator is really warm.` : `${turned} Both are shut, and both sides go cold.`, 'change');
}

function cat(s: NextDoorState, x: Side, item?: Thing): Result {
  if (s.cat !== x) return { state: s, say: null };
  const load = catLoad(s);
  const who = x === 'hers' ? 'She' : 'He';
  if (load && !isKnob(item)) return ok(put(s, load, x), `There is a doorknob tied to the cat’s collar. ${who} unties it, and scratches the cat behind the ear.`);
  if (isKnob(item)) {
    if (load) return no(s, 'The cat is carrying one already.');
    return ok(put(s, item, 'cat'), `${who} ties the doorknob to the cat’s collar. The cat does not mind, as long as the radiator is warm. It goes wherever it is warm.`);
  }
  if (item === 'wool') return no(s, asleep(s) ? 'Fast asleep. One paw twitches.' : `The cat’s eyes go completely black. ${who} puts the wool away, quickly.`);
  if (item) return tried(s, item, 'the cat');
  return no(s, asleep(s) ? 'Fast asleep, and heavy as a sack of flour.' : 'It is nobody’s cat, or everybody’s. It comes and goes by the cat flaps, and lies on whichever radiator is warm. There is a collar round its neck.');
}

function kettle(s: NextDoorState, item?: Thing): Result {
  const here = where(s, 'kettle') === 'start';
  if (!here) {
    if (item === 'kettle') return ok(put(s, 'kettle', 'start'), has(s, 'full') ? 'She puts the full kettle back on its base, close to the wall.' : 'She puts the empty kettle back on its base.');
    return item ? tried(s, item, 'the kettle base') : no(s, 'The base of her electric kettle, on a stool close to the wall.');
  }
  if (item) return tried(s, item, 'the kettle');
  if (!has(s, 'full')) return ok(put(s, 'kettle', 'hers'), 'She picks up the kettle. It is an electric one, and it is empty.');
  if (s.power === 'his') return empty(s, `She presses the switch. Nothing. ${DARK('hers')}`);
  if (s.kettle) return no(s, 'The kettle is boiling as if it would never stop. Steam rolls up the wall.');
  if (has(s, 'peeled-hers') && has(s, 'peeled-his')) return no(s, 'There is nothing left for the steam to do.');
  return ok({ ...s, kettle: true }, 'She switches the kettle on.', 'change');
}

function cross(s: NextDoorState, item?: Thing): Result {
  if (has(s, 'hole')) return item ? tried(s, item, 'the hole') : no(s, 'A tiny round hole, right through the wall. So much for hanging anything there.');
  if (has(s, 'nail-in')) return item ? tried(s, item, 'the nail') : no(s, 'Only the head of the nail is left. The rest has gone right through, and is sticking out on the other side.');
  if (item === 'nail') return ok(put(s, 'nail', 'wall'), 'He sets the long nail on the pencil cross, and pushes it in far enough to stand by itself.');
  if (item === 'hammer') {
    if (where(s, 'nail') !== 'wall') return no(s, 'He taps the pencil cross with the hammer. It sounds hollow. There is not much to this wall.');
    return ok({ ...flag(s, 'nail-in'), at: { ...s.at, nail: 'gone' } }, 'Bang. Bang. Bang. The whole nail goes in, every ridiculous inch of it, and out the other side.', 'change');
  }
  if (item) return tried(s, item, 'the pencil cross');
  return no(s, where(s, 'nail') === 'wall' ? 'The nail stands in the wall, waiting to be hit.' : 'A pencil cross on the wall between them, where he means to hang his picture. He measured it twice.');
}

function door(s: NextDoorState, x: Side, item?: Thing): Result {
  const she = x === 'hers';
  const who = she ? 'She' : 'He';
  if (!has(s, `peeled-${x}`)) {
    if (has(s, `loose-${x}`)) return item ? tried(s, item, 'the wallpaper') : ok(flag(s, `peeled-${x}`), `${who} takes hold of the soft edge of the wallpaper and pulls. It comes off in one long sigh. There is a door behind it, with a hole where its knob should be.`, 'change');
    // From her side the round thing goes under the wall, papered door or not.
    if (she && (item === 'wool' || isKnob(item))) return roll(s, item);
    if (item) return tried(s, item, 'the wallpaper');
    return no(s, `There is a door in the wall between them. You can see it. ${who} cannot: it was papered over long ago, on both sides. The paper is stuck fast. Steam would shift it.`);
  }
  const mine = knobOn(s, x);
  if (!mine) {
    if (isKnob(item)) return ok(put(s, item, `door-${x}`), `The doorknob slides into the hole, and fits. ${who} turns it, and half of something moves inside the lock. The moment ${she ? 'she' : 'he'} lets go, it springs back.`);
    if (she && item === 'wool') return roll(s, item);
    if (item) return tried(s, item, 'the door');
    return no(s, 'A door, with a hole where the knob should be. It will not open without one.');
  }
  if (she) {
    if (item === 'wool') return roll(s, item);
    if (item) return tried(s, item, 'the knob');
    if (heldRound(s)) return ok({ ...s, won: true }, 'She turns her knob, with his held round on the other side. This time the whole lock moves. The door between them opens.', 'won');
    return no(s, `She turns the knob and holds it. Half of the lock opens. The other half is ${knobOn(s, 'his') ? 'his knob, on the other side, and it has to be turned at the same time. Something would have to hold it round for him' : 'on his side, where there is no knob yet'}. She lets go, and it springs back.`);
  }
  if (item === 'wool') return ok(put(s, 'wool', 'knob'), 'He winds the wool round and round the knob, and lets the end hang down. Pull on that, and the knob turns. He pulls. It turns. He lets go, and it springs back. It wants something heavy on the end.');
  if (item === 'hammer') {
    if (where(s, 'wool') !== 'knob') return no(s, 'He balances the hammer on the knob. It slides off. It is heavy enough to turn it, if it could be hung there.');
    return ok(put(s, 'hammer', 'knob'), 'He ties the hammer to the end of the wool. It hangs there, heavy, and the knob goes round, and stays round. Half of the lock is open.', 'change');
  }
  if (item) return tried(s, item, 'the knob');
  if (where(s, 'hammer') === 'knob') return no(s, 'The weight of the hammer is holding his knob round. Half of the lock is open. The other half is hers.');
  if (where(s, 'wool') === 'knob') return no(s, 'The wool is wound round the knob, with the end hanging down. It wants something heavy on it.');
  return no(s, `He turns the knob and holds it. Half of the lock opens. The other half is ${knobOn(s, 'hers') ? 'her knob, and it has to be turned at the same time. Something would have to hold his round' : 'on her side, where there is no knob yet'}. He lets go, and it springs back.`);
}

/** Under the wall there is a gap, and the floor leans his way. */
function roll(s: NextDoorState, item: Thing): Result {
  if (item === 'wool' && s.cat !== 'hall' && !asleep(s)) {
    return ok(put(s, 'wool', 'start'), `She rolls the wool toward the gap under the wall. Before it gets there, there is a gray blur${s.cat === 'his' ? ', all the way round by the hallway' : ''}. The cat has had the wool, and carried it back to the knitting. It will do that every time, as long as it is awake and about.`);
  }
  return ok(put(s, item, 'floor-his'), `She sets the ${THING_NAMES[item]} down, and it rolls by itself: the floor leans his way. It goes through the gap under the wall, and out on the other side.`);
}

/** An item tried on something it has nothing to do with. */
function tried(s: NextDoorState, item: Thing, on: string): Result {
  return empty(s, `${sideOf(s, item) === 'hers' ? 'She' : 'He'} tries the ${thingName(s, item)} on ${on}. Nothing comes of it.`);
}

// ---------------------------------------------------------------------------
// Hints. `nextStep` knows one sure way on from anywhere she can get to;
// tests/nextdoor.test.ts wanders at random and then follows it out.

export interface Step {
  key: string;
  /** A nudge, a fuller hint, and exactly what to do. */
  say: [string, string, string];
  move: Move;
}

interface Setting {
  power?: Side;
  /** Which side is hot, or neither. */
  heat?: Side | 'none';
  music?: Music;
}

export function nextStep(s: NextDoorState): Step | null {
  if (s.won) return null;
  const use_ = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
  /** First the shared things are set the right way; then the move is made. */
  const step = (key: string, move: Move, say: [string, string, string], set: Setting = {}): Step => {
    let m = move;
    const want = set.heat === undefined ? null : { hers: set.heat !== 'his', his: set.heat !== 'hers' };
    if (set.power && set.power !== s.power) m = use_('fuse');
    else if (set.music && set.music !== s.music) m = set.music === 'off' ? use_('player') : use_(set.music);
    else if (want && want.hers !== s.valves.hers) m = use_('valve-hers');
    else if (want && want.his !== s.valves.his) m = use_('valve-his');
    return { key, say, move: m };
  };

  // ---- A hole in the wall ----
  if (!has(s, 'hole')) {
    const say: [string, string, string] = ['He wants to hang his picture on the wall between them. It is a thin wall.', 'Hammer his long nail in at the pencil cross. Then see to the end that comes out on her side.', 'Take the hammer and nail from his toolbox. Put the nail on the pencil cross, hit it with the hammer, then click the point on her side to push it back out.'];
    if (has(s, 'nail-in')) return step('nail', use_('point'), say);
    if (where(s, 'hammer') === 'start') return step('nail', use_('toolbox'), say);
    return step('nail', where(s, 'nail') === 'wall' ? use_('cross', 'hammer') : use_('cross', 'nail'), say);
  }

  // ---- The first knob: on his ledge ----
  if (where(s, 'ledge-knob') === 'start') {
    const say: [string, string, string] = ['The door in the wall needs two knobs. When his lamps are on, light comes through the hole into her dark room. Look at where it lands.', 'It lands on flowered wallpaper, where nobody could make it out. She has something plain and white in her laundry.', 'With his lamps on, take the sheet from her laundry basket and hang it on the clothesline. Look closely at it, and click what is lying on the ledge over his door.'];
    if (where(s, 'sheet') === 'start') return step('sheet', use_('laundry'), say);
    if (where(s, 'sheet') === 'hers') return step('sheet', use_('line', 'sheet'), say);
    return step('sheet', use_('in-sheet'), say, { power: 'his' });
  }

  // ---- The second knob: on her shelf ----
  if (where(s, 'shelf-knob') === 'start') {
    const say: [string, string, string] = ['The other doorknob is on her shelf, right at the edge, too high to reach. What would shake a shelf?', 'Her shelf and his are screwed to the same wall, and his record player stands on his.', 'With his lamps on, play “The Elephants’ March”.'];
    return step('march', use_('march'), say, { power: 'his' });
  }
  const loose = fallen(s);
  if (loose && isKnob(loose)) return step('march', use_('fallen'), ['Something has rolled in under the wall.', 'It is on the floor on his side, by the wall.', 'Click the doorknob on his floor.']);

  // ---- One knob each ----
  const given = (x: Side) => KNOBS.some((t) => where(s, t) === x || where(s, t) === `door-${x}`);
  if (!given('hers')) {
    const say: [string, string, string] = ['He has both knobs, and the door needs one on each side. The floor leans the wrong way for rolling one back. Who goes back and forth between them?', 'The cat does, and it wears a collar. It always goes to the warm radiator, and the two valves decide which one that is.', 'Shut her valve and open his, so the cat comes to him. Tie a doorknob to it. Then open her valve and shut his, and untie the knob on her side.'];
    if (catLoad(s)) return s.cat === 'hers' ? step('cat', use_('cat-hers'), say) : step('cat', use_('cat-hers'), say, { music: s.music === 'lullaby' ? 'off' : undefined, heat: 'hers' });
    const mine = KNOBS.find((t) => where(s, t) === 'his') as Thing;
    return s.cat === 'his' ? step('cat', use_('cat-his', mine), say) : step('cat', use_('cat-his', mine), say, { music: s.music === 'lullaby' ? 'off' : undefined, heat: 'his' });
  }
  if (!given('his')) {
    // She has both: one only has to roll down to him, or the cat has it.
    const say: [string, string, string] = ['Now she has both knobs. The door needs one on each side.', 'The floor leans his way, and there is a gap under the wall.', 'Roll one of the knobs under the wall to him: use it on the door on her side, before her door has a hole to put it in, or send it with the cat.'];
    if (catLoad(s)) return s.cat === 'his' ? step('cat', use_('cat-his'), say) : step('cat', use_('cat-his'), say, { music: s.music === 'lullaby' ? 'off' : undefined, heat: 'his' });
    const spare = KNOBS.find((t) => where(s, t) === 'hers') as Thing;
    if (!has(s, 'peeled-hers')) return step('cat', use_('door-hers', spare), say);
    return s.cat === 'hers' ? step('cat', use_('cat-hers', spare), say) : step('cat', use_('cat-hers', spare), say, { music: s.music === 'lullaby' ? 'off' : undefined, heat: 'hers' });
  }

  // ---- The wallpaper ----
  if (!has(s, 'peeled-hers') || !has(s, 'peeled-his')) {
    const say: [string, string, string] = ['The door is papered over on both sides, and only steam will shift the paste. What does she have that makes steam?', 'Her kettle stands right beside the wall. It needs water, and her lamps on. And his side needs the steam too: look at the vent.', 'Take the newspaper out of the vent on his side. Fill her kettle from the bucket, put it back, turn the fuse to her side and switch it on. Then pull the wallpaper off on both sides.'];
    if (has(s, 'loose-hers') && !has(s, 'peeled-hers')) return step('steam', use_('door-hers'), say);
    if (has(s, 'loose-his')) return step('steam', use_('door-his'), say);
    if (!has(s, 'vent')) return step('steam', use_('vent-his'), say);
    if (!has(s, 'full')) return step('steam', where(s, 'kettle') === 'hers' ? use_('bucket', 'kettle') : use_('kettle'), say);
    if (where(s, 'kettle') === 'hers') return step('steam', use_('kettle', 'kettle'), say);
    return step('steam', use_('kettle'), say, { power: 'hers' });
  }

  // ---- The knobs, in the door ----
  for (const x of ['hers', 'his'] as Side[]) {
    if (knobOn(s, x)) continue;
    const t = KNOBS.find((k) => where(s, k) === x) as Thing;
    return step('knobs', use_(x === 'hers' ? 'door-hers' : 'door-his', t), ['The door has a hole on each side, and each of them has a doorknob.', 'Each of them can put one in.', 'Use her doorknob on the door on her side, and his on his.']);
  }

  // ---- Both at once ----
  const say: [string, string, string] = ['Both knobs have to be turned at the same moment, and each springs back when it is let go. One of them has to be held round by something.', 'His hammer is heavy enough to hold his knob round, if it could hang from it. He has nothing to hang it with, but she has wool, and there is a gap under the wall. Mind the cat.', 'Open both valves, so that the cat goes out. Take the wool from her knitting and use it on the door on her side, to roll it under. He winds it round his knob and hangs the hammer on it. Then turn her knob.'];
  const wool = where(s, 'wool');
  if (wool === 'start') return step('wool', use_('knitting'), say);
  if (wool === 'hers') return asleep(s) || s.cat === 'hall' ? step('wool', use_('door-hers', 'wool'), say) : step('wool', use_('door-hers', 'wool'), say, { heat: 'none' });
  if (wool === 'floor-his') return step('wool', use_('fallen'), say);
  if (wool === 'his') return step('wool', use_('door-his', 'wool'), say);
  if (where(s, 'hammer') !== 'knob') return step('wool', use_('door-his', 'hammer'), say);
  return step('wool', use_('door-hers'), say);
}
