// Next Door: its rules.
//
// Two apartments, back to back, with one wall between them. Both are on screen
// at once, each facing that wall from its own side, so one is the mirror image
// of the other. She plays both neighbors. Whatever is on the wall has two
// sides, and whatever one of them does, the other one gets: heat, steam, noise,
// darkness, light through a hole.
//
// docs/next-door.md tells the whole route (it gives everything away).

export const NEXT_DOOR_TITLE = 'Next Door';
/** Change this when the room changes: one saved before then starts again. */
export const NEXT_DOOR_VERSION = 1;

export type Side = 'hers' | 'his';
export type Thing = 'hammer' | 'nail' | 'sheet' | 'canvas' | 'wool' | 'lily-knob' | 'star-knob';
/** Where a thing is. 'hers' and 'his' are their bags; 'start' is where it was found. */
export type Place = 'start' | Side | 'line' | 'radiator' | 'hook' | 'floor-hers' | 'floor-his' | 'cat' | 'wall' | 'door' | 'gone';
export type Flag =
  | 'nail-in' | 'hole' | 'vent' | 'snake' | 'march-freed'
  | 'loose-hers' | 'loose-his' | 'peeled-hers' | 'peeled-his' | 'wool-knob' | 'wool-table';
export type Music = 'off' | 'lullaby' | 'march';

export type Spot =
  // Her side
  | 'hall-hers' | 'piano' | 'hole-hers' | 'line' | 'sheet' | 'sheet-face' | 'in-sheet' | 'strip-hers' | 'gap-hers' | 'fallen-hers' | 'shelf' | 'radiator-hers' | 'valve-hers' | 'cat-hers' | 'fan' | 'vent-hers' | 'fuse-hers' | 'in-canvas'
  // His side
  | 'hall-his' | 'table' | 'lullaby' | 'march' | 'hole-his' | 'hook' | 'canvas' | 'canvas-face' | 'strip-his' | 'gap-his' | 'fallen-his' | 'mirror' | 'radiator-his' | 'valve-his' | 'cat-his' | 'vent-his' | 'fuse-his' | 'toolbox';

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
  fan: boolean;
  /** Where the cat is; it does not move while it is asleep. */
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
  sheet: 'wet sheet',
  canvas: 'empty canvas',
  wool: 'ball of wool',
  'lily-knob': 'brass knob with a lily',
  'star-knob': 'brass knob with a star',
};

export function newNextDoor(): NextDoorState {
  return { version: NEXT_DOOR_VERSION, room: 'both', power: 'hers', valves: { hers: true, his: true }, music: 'off', fan: false, cat: 'hall', bag: [], at: {}, flags: [], won: false };
}

export const has = (s: NextDoorState, f: Flag): boolean => s.flags.includes(f);
const START: Record<Thing, Place> = { hammer: 'start', nail: 'start', sheet: 'line', canvas: 'start', wool: 'start', 'lily-knob': 'start', 'star-knob': 'start' };
export const where = (s: NextDoorState, t: Thing): Place => s.at[t] ?? START[t];
export const sideOf = (s: NextDoorState, t: Thing): Side | null => {
  const p = where(s, t);
  return p === 'hers' || p === 'his' ? p : null;
};
export const other = (x: Side): Side => (x === 'hers' ? 'his' : 'hers');
/** One pipe, so a radiator is only really hot when the other one is shut. */
export const hot = (s: NextDoorState, x: Side): boolean => s.valves[x] && !s.valves[other(x)];
/** The record player is electric. */
export const playing = (s: NextDoorState): Music => (s.power === 'his' ? s.music : 'off');
export const stuck = (s: NextDoorState): boolean => playing(s) === 'march' && !has(s, 'march-freed');
export const asleep = (s: NextDoorState): boolean => playing(s) === 'lullaby' && s.cat !== 'hall';
export const fanRuns = (s: NextDoorState): boolean => s.fan && s.power === 'hers';
export const steaming = (s: NextDoorState): boolean => where(s, 'sheet') === 'radiator' && hot(s, 'hers');
/** Light from his side, through the hole, onto her sheet: the wall behind him, upside down. */
export const sheetPicture = (s: NextDoorState): boolean => has(s, 'hole') && s.power === 'his' && where(s, 'sheet') === 'line';
/** And the other way round. */
export const canvasPicture = (s: NextDoorState): boolean => has(s, 'hole') && s.power === 'hers' && where(s, 'canvas') === 'hook';
/** The wool, wound up by the record, holds his knob round. */
export const heldRound = (s: NextDoorState): boolean => has(s, 'wool-knob') && has(s, 'wool-table') && playing(s) !== 'off' && !stuck(s);
export const fogged = (s: NextDoorState): boolean => has(s, 'loose-his');
export const onFloor = (s: NextDoorState, x: Side): Thing | undefined => (['star-knob', 'lily-knob', 'wool'] as Thing[]).find((t) => where(s, t) === `floor-${x}`);
export const catLoad = (s: NextDoorState): Thing | undefined => (['lily-knob', 'star-knob'] as Thing[]).find((t) => where(s, t) === 'cat');

const flag = (s: NextDoorState, ...fs: Flag[]): NextDoorState => ({ ...s, flags: [...s.flags, ...fs.filter((f) => !s.flags.includes(f))] });
const put = (s: NextDoorState, t: Thing, p: Place): NextDoorState => {
  const rest = s.bag.filter((x) => x !== t);
  return { ...s, at: { ...s.at, [t]: p }, bag: p === 'hers' || p === 'his' ? [...rest, t] : rest };
};
const no = (s: NextDoorState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: NextDoorState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: NextDoorState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** What follows by itself: the cat goes where it is warm, steam rises, things fall off shelves. */
function settle(before: NextDoorState, res: Result): Result {
  let { state: s, say, fx } = res;
  if (s === before || s.won) return res;
  const more: string[] = [];
  const warm: Side | 'hall' = hot(s, 'hers') ? 'hers' : hot(s, 'his') ? 'his' : 'hall';
  if (!asleep(s) && s.cat !== warm) {
    s = { ...s, cat: warm };
    more.push(warm === 'hall' ? 'The cat gets up, looks for somewhere warmer, and goes out through the cat flap into the hallway.' : warm === 'hers' ? 'The cat flap on the left swings. A cat walks in as if it paid the rent, and lies down on her radiator.' : 'The cat flap on the right swings. A cat walks in as if it paid the rent, and lies down on his radiator.');
  }
  if (steaming(s) && !has(s, 'loose-hers')) {
    s = flag(s, 'loose-hers');
    more.push('The wet sheet hisses on the hot iron, and her whole apartment fills with steam. In the middle of the wall the wallpaper lets go, all along one edge, and curls.');
  }
  if (steaming(s) && fanRuns(s) && has(s, 'vent') && !has(s, 'loose-his')) {
    s = flag(s, 'loose-his');
    more.push('The fan drives the steam through the vent, and it rolls out into his side like weather. His mirror goes white. In the middle of his wall, too, the paper begins to curl.');
  } else if (steaming(s) && has(s, 'loose-hers') && !has(s, 'loose-his') && !steaming(before)) {
    more.push(has(s, 'vent') ? 'A few wisps find the vent, and drift back again.' : 'It drifts up to the vent, and comes back. Something is stuffed into the other side.');
  }
  if (playing(s) === 'march' && has(s, 'march-freed') && where(s, 'star-knob') === 'start') {
    const through = has(s, 'snake');
    s = put(s, 'star-knob', through ? 'floor-his' : 'floor-hers');
    more.push(`Boom, boom, boom: the whole wall shakes with it. On her shelf the brass knob walks to the edge, a step to each beat, and goes over. It rolls down the floor toward the wall${through ? ', and under it, and out on his side.' : ', and is stopped by the stuffed snake.'}`);
  }
  if (heldRound(s) && !heldRound(before)) more.push('The wool winds itself onto the turning record, pulls tight, and draws his knob round, and holds it there. Inside the wall, half of something clicks.');
  return { state: s, say: [say, ...more].filter(Boolean).join(' ') || null, fx };
}

/** Plays one move. A move that cannot be made changes nothing. */
export function play(s: NextDoorState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  if (m.type === 'join') return join(s, m.a, m.b);
  if (m.item && sideOf(s, m.item) !== SIDE_OF[m.spot]) return { state: s, say: null };
  return settle(s, use(s, m.spot, m.item));
}

function join(s: NextDoorState, a: Thing, b: Thing): Result {
  if (a === b || !sideOf(s, a) || sideOf(s, a) !== sideOf(s, b)) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  const lines: Record<string, string> = {
    'hammer+nail': 'Nail, hammer. Now all he needs is a wall.',
    'canvas+nail': 'A nail that long would go through the canvas, the frame, and whatever was behind it.',
    'lily-knob+star-knob': 'A lily and a star. They are the same size, the same brass, and they were never meant for the same hand.',
    'star-knob+wool': 'Tied to a knob, the wool would be a very short leash.',
    'sheet+wool': 'She is not going to start on the laundry and the knitting at once.',
  };
  return no(s, lines[pair] ?? null);
}

export const SIDE_OF: Record<Spot, Side> = {
  'hall-hers': 'hers', piano: 'hers', 'hole-hers': 'hers', line: 'hers', sheet: 'hers', 'sheet-face': 'hers', 'strip-hers': 'hers', 'gap-hers': 'hers', 'fallen-hers': 'hers', shelf: 'hers', 'radiator-hers': 'hers', 'valve-hers': 'hers', 'cat-hers': 'hers', fan: 'hers', 'vent-hers': 'hers', 'fuse-hers': 'hers',
  // What hangs on the one side shows the other: to touch it is to have the other one turn round.
  'in-canvas': 'hers', 'in-sheet': 'his',
  'hall-his': 'his', table: 'his', lullaby: 'his', march: 'his', 'hole-his': 'his', hook: 'his', canvas: 'his', 'canvas-face': 'his', 'strip-his': 'his', 'gap-his': 'his', 'fallen-his': 'his', mirror: 'his', 'radiator-his': 'his', 'valve-his': 'his', 'cat-his': 'his', 'vent-his': 'his', 'fuse-his': 'his', toolbox: 'his',
};

function use(s: NextDoorState, spot: Spot, item?: Thing): Result {
  switch (spot) {
    // ---- What both of them have ----
    case 'hall-hers':
    case 'hall-his': {
      const she = spot === 'hall-hers';
      if (item) return tried(s, item, 'the front door');
      return no(s, `${she ? 'Her' : 'His'} front door. A week of rain has swollen the wood, and it will not move. Only the cat flap still works. ${she ? 'She has shouted, but there is nobody out there.' : 'He has put his shoulder to it. Now he has a shoulder.'}`);
    }
    case 'fuse-hers':
    case 'fuse-his': {
      if (item) return tried(s, item, 'the fuse box');
      const power = other(s.power);
      return ok({ ...s, power }, power === 'his' ? 'Clunk. Her lamps go out, and through the wall his come on. The two apartments have only ever had one good fuse between them.' : 'Clunk. His lamps go out, and through the wall hers come on. The two apartments have only ever had one good fuse between them.', 'change');
    }
    case 'valve-hers':
    case 'valve-his':
      return valve(s, spot === 'valve-hers' ? 'hers' : 'his', item);
    case 'radiator-hers':
    case 'radiator-his':
      return radiator(s, spot === 'radiator-hers' ? 'hers' : 'his', item);
    case 'cat-hers':
    case 'cat-his':
      return cat(s, spot === 'cat-hers' ? 'hers' : 'his', item);
    case 'strip-hers':
    case 'strip-his':
      return strip(s, spot === 'strip-hers' ? 'hers' : 'his', item);
    case 'fallen-hers':
    case 'fallen-his': {
      const x: Side = spot === 'fallen-hers' ? 'hers' : 'his';
      const t = onFloor(s, x);
      if (!t) return { state: s, say: null };
      return ok(put(s, t, x), x === 'hers' ? `She picks up the ${THING_NAMES[t]}.` : `He picks up the ${THING_NAMES[t]}. It is not his. Nothing that turns up here ever is.`);
    }

    // ---- Her side ----
    case 'piano':
      if (item) return tried(s, item, 'the piano');
      if (stuck(s)) return ok(flag(s, 'march-freed'), 'She plays one enormous chord, with both hands and an elbow. The piano jumps, the wall jumps, and on the other side of it the needle jumps too, clean over the scratch. The march goes marching on.', 'change');
      if (playing(s) === 'lullaby') return no(s, 'She joins in with the lullaby through the wall, very softly. The cat’s ear turns, and turns back.');
      return no(s, playing(s) === 'march' ? 'She joins in. It is that kind of march.' : 'She plays a chord. The piano stands hard against the wall, and you can feel it in the floor on the other side.');
    case 'hole-hers':
      if (has(s, 'hole')) return item ? tried(s, item, 'the hole') : no(s, 'A hole no wider than a pinhead, right through the wall. With her eye to it there is only light, or no light. It comes out of the hole in a thin, spreading line.');
      if (!has(s, 'nail-in')) return no(s, 'Plain wallpaper, above the piano.');
      if (item) return tried(s, item, 'the point of the nail');
      return ok(flag(s, 'hole'), 'Something sharp is sticking out of her wallpaper. She puts a thumbtack box against it and pushes, hard. It slides back through the wall, and something tinkles on the floor next door. It leaves a tiny, perfectly round hole.', 'change');
    case 'line':
      if (where(s, 'sheet') === 'line') return { state: s, say: null };
      if (item === 'sheet') return ok(put(s, 'sheet', 'line'), 'She pegs the sheet back up, flat and white. It drips.');
      if (item) return tried(s, item, 'the clothesline');
      return empty(s, 'An empty clothesline.');
    case 'sheet':
      if (where(s, 'sheet') !== 'line') return { state: s, say: null };
      if (item) return tried(s, item, 'the sheet');
      return ok(put(s, 'sheet', 'hers'), 'She takes the sheet off the line. It has been there two days, and it is as wet as when she hung it up.');
    case 'sheet-face':
      if (where(s, 'sheet') !== 'line') return { state: s, say: null };
      if (item) return tried(s, item, 'the sheet');
      if (!sheetPicture(s)) return no(s, 'A big white sheet, pegged to the clothesline. It has rained for a week, and it will not dry.');
      return no(s, where(s, 'lily-knob') === 'start' ? 'There is a picture on the sheet, and it is moving. Rain is falling up a window. A wardrobe hangs from a wooden ceiling by its feet. It is somebody’s room, upside down and back to front, and not a part of it you have seen before.' : 'His other wall, upside down: the window, the wardrobe, and nothing on top of it now.');
    case 'in-canvas':
      if (!canvasPicture(s) || where(s, 'wool') !== 'start') return { state: s, say: null };
      return ok(put(s, 'wool', 'hers'), 'She turns round. There, behind her, is the armchair, right way up, with her knitting basket on it. She takes the ball of wool.');
    case 'gap-hers':
      return gap(s, item);
    case 'shelf':
      if (item) return tried(s, item, 'the shelf');
      if (where(s, 'star-knob') === 'start') return no(s, 'A china dog, a brass knob that came with the apartment, and a glass bird, on a shelf she needs a ladder for. She does not have a ladder. Whenever a truck goes by, they tremble, and each time they stand a little closer to the edge.');
      return no(s, 'A china dog and a glass bird, looking down at where the knob went.');
    case 'fan':
      if (item) return tried(s, item, 'the fan');
      // Without power nothing changes, so nothing is remembered either.
      if (s.power === 'his') return empty(s, 'She presses the switch of the fan. Nothing happens. While her lamps are out, nothing electric works on her side.');
      if (s.fan) return ok({ ...s, fan: false }, 'She switches the fan off.', 'change');
      return ok({ ...s, fan: true }, 'The fan starts up, and blows straight at the vent.', 'change');
    case 'vent-hers':
      if (item) return tried(s, item, 'the vent');
      return no(s, has(s, 'vent') ? 'A brass vent, high up. Through it comes a smell of paint and coffee.' : 'A brass vent, high up. No air comes through it. Somebody has stuffed the other side with newspaper. She thinks it may have been about the piano.');

    // ---- His side ----
    case 'toolbox':
      if (where(s, 'hammer') !== 'start') return empty(s, 'Screws, string too short to use, half a candle. Nothing he needs.');
      if (item) return tried(s, item, 'the toolbox');
      return ok(put(put(s, 'hammer', 'his'), 'nail', 'his'), 'A hammer, and one nail. It is a ridiculous nail, as long as his hand. It is the only one he has.');
    case 'hole-his':
      return pencilCross(s, item);
    case 'canvas':
      if (where(s, 'canvas') === 'start') return item ? tried(s, item, 'the canvas') : ok(put(s, 'canvas', 'his'), 'The picture he means to hang. There is nothing on it yet. It is a clean white canvas; he is still deciding.');
      if (where(s, 'canvas') !== 'hook') return { state: s, say: null };
      if (item) return tried(s, item, 'the canvas');
      return ok(put(s, 'canvas', 'his'), 'He lifts the canvas down again.');
    case 'canvas-face':
      if (where(s, 'canvas') !== 'hook') return { state: s, say: null };
      if (item) return tried(s, item, 'the canvas');
      if (!canvasPicture(s)) return no(s, 'A clean white canvas, turning a little on its cord. There is nothing on it.');
      return no(s, where(s, 'wool') === 'start' ? 'His picture has painted itself: an armchair, upside down, with a knitting basket that ought to be falling out of it. He has never seen the room before. Neither have you.' : 'Her other wall, upside down: the armchair, the books, the empty basket.');
    case 'hook':
      if (where(s, 'canvas') === 'hook') return { state: s, say: null };
      if (item === 'canvas') return ok(put(s, 'canvas', 'hook'), 'He hangs the empty canvas from the hook in the ceiling. It turns, and comes to rest. It is not where he wanted it, but it is something to look at.');
      if (item) return tried(s, item, 'the hook');
      return no(s, 'A hook in the ceiling, for a lamp there never was.');
    case 'in-sheet':
      if (!sheetPicture(s) || where(s, 'lily-knob') !== 'start') return { state: s, say: null };
      return ok(put(s, 'lily-knob', 'his'), 'He turns round. There is his wardrobe, right way up; and on top of it, behind the edge, where he has never once looked, something is shining. He gets on a chair. It is a brass knob with a lily on it, and a ribbon through it, as if it had been a present.');
    case 'table':
      return table(s, item);
    case 'lullaby':
    case 'march': {
      if (item) return tried(s, item, 'the record');
      if (s.music === spot) return ok({ ...s, music: 'off' }, 'He lifts the needle off.', 'change');
      if (s.power === 'hers') return empty(s, 'He tries the record, but the player will not turn, and he puts it back. While his lamps are out, nothing electric works on his side.');
      const next = { ...s, music: spot };
      if (spot === 'lullaby') return ok(next, `He puts on “Cradle Song”. It comes through the wall like warm milk.${s.cat !== 'hall' ? ' On the radiator the cat gives one enormous yawn, and is gone.' : ''}`, 'change');
      return ok(next, has(s, 'march-freed') ? 'He puts on “The Elephants’ March”. The wall goes boom, boom, boom.' : 'He puts on “The Elephants’ March”. It gets as far as boom, ba-boom, click. Boom, ba-boom, click. There is a scratch. He has tried breathing on it. What it needs is a good thump, and he does not dare.', 'change');
    }
    case 'mirror':
      if (item) return tried(s, item, 'the mirror');
      return no(s, fogged(s) ? 'On the fogged glass an old drawing has come up, done by somebody’s finger long ago: a wall, and in the wall a door. A little person stands on each side of it, each with a hand on a knob. Both hands are turning.' : 'A mirror. He looks like somebody who has been indoors for a week.');
    case 'vent-his':
      if (has(s, 'vent')) return item ? tried(s, item, 'the vent') : no(s, 'A brass vent, high up. Through it comes a smell of laundry.');
      return ok(flag(s, 'vent'), 'He pulls the newspaper out of the vent. He put it there the day the piano came. The paper is from March. Air moves.', 'change');
    case 'gap-his':
      if (item === 'wool' || item === 'lily-knob' || item === 'star-knob') return empty(s, `He gives the ${THING_NAMES[item]} a push toward the gap. It goes halfway, thinks better of it, and rolls back to his feet. The whole building leans his way.`);
      if (item) return tried(s, item, 'the gap');
      return no(s, 'A gap under the skirting, just here and nowhere else. A marble, two buttons and a hazelnut are lying in front of it. None of them is his. Things simply arrive.');
  }
}

function valve(s: NextDoorState, x: Side, item?: Thing): Result {
  if (item) return tried(s, item, 'the valve');
  const next = { ...s, valves: { ...s.valves, [x]: !s.valves[x] } };
  const who = x === 'hers' ? 'She' : 'He';
  const turned = `${who} turns the valve ${next.valves[x] ? 'open' : 'shut'}.`;
  if (hot(next, 'hers')) return ok(next, `${turned} The pipes knock. With nowhere else to go, all the heat comes out on her side.`, 'change');
  if (hot(next, 'his')) return ok(next, `${turned} The pipes knock. With nowhere else to go, all the heat comes out on his side.`, 'change');
  return ok(next, next.valves.hers ? `${turned} The heat divides itself between the two of them, and neither is warm.` : `${turned} Both are shut now. The pipes groan, and both sides go cold.`, 'change');
}

function radiator(s: NextDoorState, x: Side, item?: Thing): Result {
  if (x === 'hers') {
    if (item === 'sheet') return ok(put(s, 'sheet', 'radiator'), hot(s, 'hers') ? 'She spreads the wet sheet over the radiator.' : 'She spreads the wet sheet over the radiator. It lies there, dripping. The iron is barely warm.');
    if (!item && where(s, 'sheet') === 'radiator') return ok(put(s, 'sheet', 'hers'), 'She takes the sheet off the radiator. It is still wet. She is beginning to think it always will be.');
  }
  if (item) return tried(s, item, 'the radiator');
  if (hot(s, x)) return no(s, 'Too hot to touch.');
  return no(s, s.valves[x] ? 'Barely warm. One pipe feeds both apartments, and it has never been enough for two.' : 'Stone cold. Its valve is shut.');
}

function cat(s: NextDoorState, x: Side, item?: Thing): Result {
  if (s.cat !== x) return { state: s, say: null };
  const load = catLoad(s);
  if (load && !item) return ok(put(s, load, x), `The ${THING_NAMES[load]} is tied to the cat’s collar. ${x === 'hers' ? 'She' : 'He'} unties it. The cat pretends not to have known.`);
  if (item === 'lily-knob' || item === 'star-knob') {
    if (load) return no(s, 'The cat is carrying enough.');
    if (!asleep(s)) return no(s, 'The cat sees it coming, and folds itself flat. Nobody ties anything to this cat while it is awake.');
    return ok(put(s, item, 'cat'), `The cat is fast asleep. ${x === 'hers' ? 'She' : 'He'} ties the ${THING_NAMES[item]} to its collar, holding ${x === 'hers' ? 'her' : 'his'} breath. One whisker moves.`);
  }
  if (item === 'wool') return no(s, asleep(s) ? 'Even asleep, one paw opens and shuts.' : `The cat’s eyes go completely black. ${x === 'hers' ? 'She' : 'He'} puts the wool away, quickly.`);
  if (item) return tried(s, item, 'the cat');
  return no(s, asleep(s) ? 'Fast asleep, and heavy as a sack of flour. It would not notice an earthquake.' : 'Nobody’s cat, or everybody’s. It goes wherever the warm radiator is. It looks up: it is not asleep, it is only resting its eyes.');
}

/** Her end of the gap under the wall. The building leans, so round things roll through to him. */
function gap(s: NextDoorState, item?: Thing): Result {
  if (!has(s, 'snake')) {
    if (item) return empty(s, 'The stuffed snake is in the way.');
    return ok(flag(s, 'snake'), 'She picks up the stuffed snake that keeps the draft out, and puts it round the leg of the piano. There is a gap under the skirting, just here and nowhere else, and cold air coming through it.', 'change');
  }
  if (item === 'wool') {
    // A cat that is awake, anywhere in either apartment, will not let a ball of wool go by.
    if (s.cat !== 'hall' && !asleep(s)) return ok(put(s, 'wool', 'start'), 'She sets the wool rolling toward the gap. It never gets there. There is a gray blur, a thump, and the cat is back on the radiator as if it had never left. The ball of wool is gone: back in the basket on the armchair behind her, a good deal smaller.');
    return ok(put(s, 'wool', 'floor-his'), 'She sets the wool rolling. It goes down the slope of the floor, under the wall, and out on the other side.');
  }
  if (item === 'star-knob' || item === 'lily-knob') return ok(put(s, item, 'floor-his'), `She lets go of the ${THING_NAMES[item]}. It rolls down the slope of the floor all by itself, under the wall, and out on the other side.`);
  if (item) return tried(s, item, 'the gap');
  return no(s, 'A gap under the skirting, as wide as a door and as high as an orange. She puts a pencil down, and it rolls through. The whole building leans that way.');
}

function pencilCross(s: NextDoorState, item?: Thing): Result {
  if (has(s, 'hole')) return item ? tried(s, item, 'the hole') : no(s, 'A hole no wider than a pinhead, right through the wall. So much for hanging anything there.');
  if (has(s, 'nail-in')) return item ? tried(s, item, 'the nail') : no(s, 'He hit it so hard that only the head is left. It must have gone a long way in. It must have gone out again.');
  if (item === 'nail') return ok(put(s, 'nail', 'wall'), 'He sets the point of the nail on the pencil cross, and pushes it in far enough to stand by itself.');
  if (item === 'hammer') {
    if (where(s, 'nail') !== 'wall') return no(s, 'He taps the pencil cross with the hammer. It sounds thin. There is not much to this wall.');
    return ok({ ...flag(put(s, 'hammer', 'gone'), 'nail-in'), at: { ...s.at, hammer: 'gone', nail: 'gone' } }, 'Bang. Bang. Bang. The whole nail goes in, every ridiculous inch of it. On the other side, above the piano, the point comes out through the wallpaper.', 'change');
  }
  if (item) return tried(s, item, 'the pencil cross');
  if (where(s, 'nail') === 'wall') return no(s, 'The nail stands there, waiting to be hit.');
  return no(s, 'A small pencil cross, where he means to hang his picture. He measured it twice.');
}

function table(s: NextDoorState, item?: Thing): Result {
  if (item === 'wool') return tieWool(s, 'wool-table');
  if (item) return tried(s, item, 'the record player');
  if (has(s, 'wool-knob') && !has(s, 'wool-table')) return tieWool(s, 'wool-table');
  if (has(s, 'wool-table')) return no(s, heldRound(s) ? 'The record turns, the wool is wound tight, and the knob stays where it is.' : 'The wool is looped round the spindle.');
  if (playing(s) === 'off') return no(s, s.music === 'off' ? 'A record player, and two records: “Cradle Song” and “The Elephants’ March”. It stands hard against the wall.' : 'The record lies there, not turning. There is no power on this side.');
  return no(s, 'Round and round and round. It is a strong little motor.');
}

/** One end to the knob, one to the spindle, in either order. The wool stays where it is tied. */
function tieWool(s: NextDoorState, end: 'wool-knob' | 'wool-table'): Result {
  const rest = end === 'wool-knob' ? 'wool-table' : 'wool-knob';
  const next = flag(put(s, 'wool', 'door'), end);
  const what = end === 'wool-knob' ? 'ties one end of the wool to his knob' : 'loops one end of the wool round the spindle of the record player';
  if (!has(s, rest)) return ok(next, `He ${what}. The rest of it lies on the floor.`);
  return ok(next, `He ${what}. Now it runs from the one to the other.`);
}

function strip(s: NextDoorState, x: Side, item?: Thing): Result {
  const she = x === 'hers';
  const mine: Thing = she ? 'lily-knob' : 'star-knob';
  const sign = she ? 'lily' : 'star';
  if (!has(s, `peeled-${x}`)) {
    if (has(s, `loose-${x}`)) return item ? tried(s, item, 'the wallpaper') : ok(flag(s, `peeled-${x}`), `${she ? 'She' : 'He'} takes hold of the curling edge and pulls. The whole strip comes away in one long sigh. Behind it is not a wall. It is a door, with a brass plate, and a ${sign} on the plate, and a square peg where the knob should be.`, 'change');
    if (item) return tried(s, item, 'the wallpaper');
    return no(s, `${she ? 'Her' : 'His'} wallpaper. Just here, one strip of it does not line up with the rest: the flowers are all a hand too low. It was put up by somebody in a hurry. It is stuck fast, with the old kind of paste that only steam will shift.`);
  }
  if (where(s, mine) !== 'door') {
    if (item === mine) return ok(put(s, mine, 'door'), `The knob with the ${sign} slides onto the peg, and grips. ${she ? 'She' : 'He'} turns it. It goes round, and something in the wall moves half an inch; and the moment ${she ? 'she' : 'he'} lets go, it springs back.`);
    if (item === 'lily-knob' || item === 'star-knob') return no(s, `It goes on, and spins, and does not grip. The plate has a ${sign} on it. This one is for the other side.`);
    if (item) return tried(s, item, 'the door');
    return no(s, `A door, with no knob. The brass plate has a ${sign} on it, and a square peg.`);
  }
  if (!she) {
    if (item === 'wool') return tieWool(s, 'wool-knob');
    if (item) return tried(s, item, 'the knob');
    if (has(s, 'wool-table') && !has(s, 'wool-knob')) return tieWool(s, 'wool-knob');
    if (heldRound(s)) return no(s, 'The wool is holding it round, as far as it will go. Half of the lock is open. The other half is on the other side.');
    return no(s, has(s, 'wool-knob') ? 'The wool hangs slack. The knob has sprung back.' : 'He turns the knob, and holds it. Something in the wall moves halfway, and waits. He has only the two hands, and they are both on this side. When he lets go, it springs back.');
  }
  if (item) return tried(s, item, 'the knob');
  if (heldRound(s)) return ok({ ...s, won: true }, 'She turns her knob. This time there is no half about it. The lock opens all the way through, from both sides at once, and where there was a wall there is a doorway, with somebody standing in it.', 'won');
  return no(s, 'She turns the knob, and holds it. Something in the wall moves halfway, and waits, as if for somebody else. When she lets go, it springs back.');
}

/** An item tried on something it has nothing to do with. */
function tried(s: NextDoorState, item: Thing, on: string): Result {
  return empty(s, `${sideOf(s, item) === 'hers' ? 'She' : 'He'} tries the ${THING_NAMES[item]} on ${on}. Nothing comes of it.`);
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
    if (set.power && set.power !== s.power) m = use_('fuse-hers');
    else if (set.music && set.music !== s.music) m = set.music === 'off' ? use_(s.music as 'lullaby' | 'march') : use_(set.music);
    else if (want && want.hers !== s.valves.hers) m = use_('valve-hers');
    else if (want && want.his !== s.valves.his) m = use_('valve-his');
    return { key, say, move: m };
  };

  // ---- A hole in the wall ----
  if (!has(s, 'hole')) {
    const say: [string, string, string] = ['He wants to hang a picture. It is a very long nail, and a very thin wall.', 'Let him hammer the nail in at the pencil cross. Then look at what comes out on the other side, above the piano.', 'On the right, take the hammer and the nail from the toolbox. Put the nail on the pencil cross, hit it with the hammer, then push the point back from the left side.'];
    if (has(s, 'nail-in')) return step('nail', use_('hole-hers'), say);
    if (where(s, 'hammer') === 'start') return step('nail', use_('toolbox'), say);
    return step('nail', where(s, 'nail') === 'wall' ? use_('hole-his', 'hammer') : use_('hole-his', 'nail'), say);
  }

  // ---- The wall behind him ----
  const lily = where(s, 'lily-knob');
  if (lily === 'start') {
    const say: [string, string, string] = ['Light comes through the hole in a thin, spreading line. What if it fell on something white, in a dark room?', 'Switch the fuse so that his side is bright and hers is dark, and look closely at her sheet. It shows the one wall of his apartment you have never seen.', 'Hang the sheet on her clothesline, switch the fuse to his side, look closely at the sheet, and click what shines on top of the wardrobe. It is upside down.'];
    if (where(s, 'sheet') === 'hers') return step('sheet', use_('line', 'sheet'), say);
    if (where(s, 'sheet') === 'radiator') return step('sheet', use_('radiator-hers'), say);
    return step('sheet', use_('in-sheet'), say, { power: 'his' });
  }

  // ---- The cat takes it across ----
  if (lily !== 'hers' && lily !== 'door') {
    const say: [string, string, string] = ['Something small has to get from his side to hers. Somebody in this building goes back and forth all day.', 'The cat goes wherever the hot radiator is, and the valves decide that. But it will not have anything tied to it while it is awake. He has a record for that.', 'Shut her valve so that the cat comes to him. Switch the fuse to his side and play “Cradle Song”. Tie the knob to the sleeping cat. Stop the record, then shut his valve and open hers, and untie the knob on her side.'];
    if (lily === 'floor-his') return step('cat', use_('fallen-his'), say);
    if (lily === 'cat') return s.cat === 'hers' ? step('cat', use_('cat-hers'), say) : step('cat', use_('cat-hers'), say, { music: 'off', heat: 'hers' });
    // It carries one thing at a time: whatever it has already comes off first.
    if (catLoad(s) && s.cat !== 'hall') return step('cat', use_(s.cat === 'hers' ? 'cat-hers' : 'cat-his'), say);
    // Asleep on the wrong radiator, it has to be woken before it will move.
    if (s.cat === 'hers' && asleep(s)) return step('cat', use_('lullaby'), say);
    if (s.cat === 'his') return step('cat', use_('cat-his', 'lily-knob'), say, { power: 'his', music: 'lullaby' });
    return step('cat', use_('cat-his', 'lily-knob'), say, { heat: 'his', music: s.music === 'lullaby' ? 'off' : undefined });
  }

  // ---- The knob on her shelf ----
  const star = where(s, 'star-knob');
  if (star !== 'his' && star !== 'door') {
    const say: [string, string, string] = ['There is a brass knob on her shelf, too high to reach, and already near the edge. What makes a shelf shake?', '“The Elephants’ March” would do it, if it did not stick. The record player and the piano stand back to back against the same wall.', 'With the fuse on his side, play “The Elephants’ March”, and then click her piano. When the knob has fallen, move the stuffed snake and let it roll under the wall to him.'];
    if (star === 'start') return step('march', use_('piano'), say, { power: 'his', music: 'march' });
    if (star === 'floor-hers') return step('march', use_('fallen-hers'), say);
    if (star === 'floor-his') return step('march', use_('fallen-his'), say);
    if (star === 'cat') return s.cat === 'his' ? step('march', use_('cat-his'), say) : step('march', use_('cat-his'), say, { music: 'off', heat: 'his' });
    return step('march', has(s, 'snake') ? use_('gap-hers', 'star-knob') : use_('gap-hers'), say);
  }

  // ---- The wallpaper, on both sides ----
  if (!has(s, 'peeled-hers') || !has(s, 'peeled-his')) {
    const say: [string, string, string] = ['On both sides of the wall, in the same place, one strip of wallpaper does not line up. It is held by paste that only steam will shift.', 'She has a sheet that will not dry, and a radiator that can be made very hot. His side needs the steam as well: there is a vent, if it were not stuffed, and a fan.', 'He pulls the paper out of the vent. Switch the fuse to her side and turn on the fan. Shut his valve and open hers, and put the wet sheet on her radiator. Then pull the strip off on each side.'];
    if (has(s, 'loose-hers') && !has(s, 'peeled-hers')) return step('steam', use_('strip-hers'), say);
    if (has(s, 'loose-his')) return step('steam', use_('strip-his'), say);
    if (!has(s, 'vent')) return step('steam', use_('vent-his'), say);
    if (!s.fan) return step('steam', use_('fan'), say, { power: 'hers' });
    if (where(s, 'sheet') === 'line') return step('steam', use_('sheet'), say);
    if (where(s, 'sheet') === 'hers') return step('steam', use_('radiator-hers', 'sheet'), say);
    return step('steam', use_('radiator-hers'), say, { power: 'hers', heat: 'hers' });
  }
  if (lily !== 'door' || star !== 'door') {
    const say: [string, string, string] = ['A door, and two brass plates. Look at what is on them.', 'Her plate has a lily, his has a star. Each of them has been keeping the other one’s knob.', 'Put the knob with the lily on her side of the door, and the knob with the star on his.'];
    return lily !== 'door' ? step('knobs', use_('strip-hers', 'lily-knob'), say) : step('knobs', use_('strip-his', 'star-knob'), say);
  }

  // ---- Both at once ----
  const wool = where(s, 'wool');
  const say: [string, string, string] = wool === 'start'
    ? ['Both knobs have to be turned at the same time, and you can only click one. Something will have to hold his. There may be something for it on the wall behind her.', 'The hole works both ways. He has something flat and white, too.', 'Hang the empty canvas on the hook in his ceiling, switch the fuse to her side, look closely at the canvas, and click the wool in the basket.']
    : ['Both knobs have to be turned at the same time, and you can only click one. What on his side keeps turning all by itself?', 'The record player is strong enough to pull on a thread. The wool has to get to him first; mind the cat.', 'Open both valves so that the cat goes out, and roll the wool under the wall. He ties it to his knob and to the record player. With the fuse on his side, play a record, and turn her knob.'];
  if (wool === 'start') {
    const canvas = where(s, 'canvas');
    if (canvas === 'start') return step('wool', use_('canvas'), say);
    if (canvas === 'his') return step('wool', use_('hook', 'canvas'), say);
    return step('wool', use_('in-canvas'), say, { power: 'hers' });
  }
  if (wool === 'hers') return step('roll', has(s, 'snake') ? use_('gap-hers', 'wool') : use_('gap-hers'), say, { music: s.cat !== 'hall' ? 'off' : undefined, heat: 'none' });
  if (wool === 'floor-his') return step('roll', use_('fallen-his'), say);
  if (wool === 'his') return step('both', use_('strip-his', 'wool'), say);
  if (!has(s, 'wool-knob')) return step('both', use_('strip-his'), say);
  if (!has(s, 'wool-table')) return step('both', use_('table'), say);
  // A march that still sticks only jerks at the thread.
  if (s.music === 'march' && !has(s, 'march-freed')) return step('both', use_('piano'), say, { power: 'his' });
  return step('both', use_('strip-hers'), say, { power: 'his', music: s.music === 'off' ? 'lullaby' : undefined });
}
