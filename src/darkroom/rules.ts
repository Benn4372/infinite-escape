// The Darkroom: its rules.
//
// Three rooms of an old photographer's studio, and a front door with three locks.
// One thing changes everything: the light, which is white, red or out in the
// whole place at once. Red light hides whatever is red. Glass plates and photo
// paper may only come out in red light. In the dark, only what shines is seen.
//
// Everything a thing does here is what it really does: plates that cannot see
// red, coffee for developer, old negatives used as window glass.
//
// docs/the-darkroom.md tells the whole route (it gives everything away).

export const DARKROOM_TITLE = 'The Darkroom';
/** Change this when the room changes: one saved before then starts again. */
export const DARKROOM_VERSION = 1;

export type RoomId = 'shop' | 'studio' | 'dark';
export type Light = 'white' | 'red' | 'out';
export const DROPS = ['garden', 'moon', 'plain'] as const;
export type Drop = (typeof DROPS)[number];
/** What can be on a glass plate: 'empty' is no plate in the holder at all, 'fresh' one that has seen nothing. */
export type Picture = 'her' | 'trail' | 'writing' | 'garden' | 'moon' | 'dot' | 'black' | 'white';
export type Plate = 'empty' | 'fresh' | Picture;
export type Thing = 'coffee' | 'dark-key' | 'winder' | 'knife' | 'soda' | 'holder' | 'lens' | 'neg-her' | 'neg-him' | 'paper' | 'print' | 'front-key';
export type Place = 'start' | 'bag' | 'gone' | 'camera' | 'enlarger';
export type Flag = 'till' | 'dark-door' | 'winder-in' | 'tray-coffee' | 'tray-soda' | 'saw-trail' | 'saw-writing' | 'photo' | 'board' | 'lock-key' | 'lock-shapes' | 'lock-word';

export type Spot =
  | 'switch'
  // The shop
  | 'front-door' | 'keyhole' | 'portraits' | 'empty-frame' | 'ledger' | 'price-list' | 'till' | 'window' | 'pane' | 'coffee'
  // The studio
  | 'dark-door' | 'backdrop' | 'roll' | 'chair' | 'birdie' | 'camera' | 'lens' | 'holder' | 'timer' | 'shutter' | 'notice' | 'board' | 'wrong-board'
  // The darkroom
  | 'trays' | 'developer' | 'soda' | 'plates' | 'paper' | 'knife' | 'enlarger' | 'carrier' | 'enlarger-lens' | 'easel'
  | 'prints' | 'print-dog' | 'print-freckles' | 'print-breakfast' | 'print-trail' | 'print-writing' | 'print-photo';

export type Move =
  | { type: 'use'; spot: Spot; item?: Thing }
  | { type: 'go'; to: RoomId }
  | { type: 'join'; a: Thing; b: Thing }
  /** The light switch, the same three-way switch in every room. */
  | { type: 'light'; to: Light }
  /** A key of the till, a wheel of shapes, a wheel of letters. */
  | { type: 'press'; i: number }
  | { type: 'shape'; i: number }
  | { type: 'letter'; i: number };
export type Effect = 'no' | 'empty' | 'won' | 'change' | 'flash';

export interface DarkroomState {
  version: number;
  room: RoomId;
  light: Light;
  drop: Drop;
  /** The birdie is wound, and flying. */
  birdie: boolean;
  /** The shutter stays open while the bulb is held, or only for a blink. */
  long: boolean;
  plate: Plate;
  /** What has been rung up on the till so far. */
  rung: string;
  shapes: number[];
  letters: number[];
  bag: Thing[];
  at: Partial<Record<Thing, Place>>;
  flags: Flag[];
  won: boolean;
}

export interface Result {
  state: DarkroomState;
  say: string | null;
  fx?: Effect;
}

/** The till wants what "By moonlight" costs: $4.75. */
export const PRICE = '475';
export const SHAPES = ['boat', 'star', 'key', 'fish', 'moon', 'heart', 'house', 'bird'] as const;
export type Shape = (typeof SHAPES)[number];
/** What the birdie draws in the air, from left to right. */
export const TRAIL: Shape[] = ['fish', 'star', 'house', 'heart'];
export const WORD = 'ELOPE';
export const LETTERS = ['SBETLCMR', 'ALIOEHMU', 'OAEISNLR', 'TLPNKSDR', 'ERSTDYKN'];

const ALL_NAMES: Record<Thing, string> = {
  coffee: 'pot of cold coffee',
  'dark-key': 'small key',
  winder: 'little winding key',
  knife: 'thin flat knife',
  soda: 'tin of washing soda',
  holder: 'plate holder',
  lens: 'brass lens',
  'neg-her': 'glass negative of her',
  'neg-him': 'glass negative of him',
  paper: 'blank photo paper',
  print: 'paper that has seen the light',
  'front-key': 'big front door key',
};
export function thingName(s: DarkroomState, t: Thing): string {
  if (t === 'holder') return s.plate === 'empty' ? 'empty plate holder' : s.plate === 'fresh' ? 'plate holder, loaded' : 'plate holder, used';
  return ALL_NAMES[t];
}

/** The switch goes round: white, red, out. */
export const NEXT_LIGHT: Record<Light, Light> = { white: 'red', red: 'out', out: 'white' };

export function newDarkroom(): DarkroomState {
  return { version: DARKROOM_VERSION, room: 'shop', light: 'white', drop: 'garden', birdie: false, long: false, plate: 'her', rung: '', shapes: [4, 0, 2, 7], letters: [0, 0, 1, 0, 1], bag: [], at: {}, flags: [], won: false };
}

const START: Partial<Record<Thing, Place>> = { holder: 'camera', lens: 'camera' };
export const has = (s: DarkroomState, f: Flag): boolean => s.flags.includes(f);
export const where = (s: DarkroomState, t: Thing): Place => s.at[t] ?? START[t] ?? 'start';
export const used = (p: Plate): p is Picture => p !== 'empty' && p !== 'fresh';
export const developerReady = (s: DarkroomState): boolean => has(s, 'tray-coffee') && has(s, 'tray-soda');
export const wordNow = (s: DarkroomState): string => s.letters.map((n, i) => LETTERS[i]?.[n] ?? '').join('');
export const locksLeft = (s: DarkroomState): number => (['lock-key', 'lock-shapes', 'lock-word'] as Flag[]).filter((f) => !has(s, f)).length;
export const inEnlarger = (s: DarkroomState): Thing[] => (['neg-her', 'neg-him'] as Thing[]).filter((t) => where(s, t) === 'enlarger');

const WAYS: Record<RoomId, RoomId[]> = { shop: ['studio'], studio: ['shop', 'dark'], dark: ['studio'] };
export const waysFrom = (r: RoomId): RoomId[] => WAYS[r];

const flag = (s: DarkroomState, ...fs: Flag[]): DarkroomState => ({ ...s, flags: [...s.flags, ...fs.filter((f) => !s.flags.includes(f))] });
const put = (s: DarkroomState, t: Thing, p: Place): DarkroomState => {
  const rest = s.bag.filter((x) => x !== t);
  return { ...s, at: { ...s.at, [t]: p }, bag: p === 'bag' ? [...rest, t] : rest };
};
const no = (s: DarkroomState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: DarkroomState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: DarkroomState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** Plays one move. A move that cannot be made from here changes nothing. */
export function play(s: DarkroomState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  const res = apply(s, m);
  // The third lock: the door swings open by itself.
  if (locksLeft(res.state) === 0 && res.state.room === 'shop') return { state: { ...res.state, won: true }, say: 'That was the last one. The old door gives a sigh, and swings open on the street.', fx: 'won' };
  return res;
}

const LIGHT_SAYS: Record<Light, string> = {
  white: 'Click. White light, all through the house.',
  red: 'Click. Everything goes red: red walls, red hands, red air.',
  out: 'Click. Dark. You can just make out the edges of things.',
};

function apply(s: DarkroomState, m: Move): Result {
  switch (m.type) {
    case 'go':
      if (!WAYS[s.room].includes(m.to)) return { state: s, say: null };
      if (m.to === 'dark' && !has(s, 'dark-door')) return { state: s, say: null };
      return ok({ ...s, room: m.to }, null);
    case 'light':
      if (s.light === m.to) return { state: s, say: null };
      return ok({ ...s, light: m.to }, LIGHT_SAYS[m.to], 'change');
    case 'join':
      return join(s, m.a, m.b);
    case 'press': {
      if (s.room !== 'shop' || has(s, 'till')) return { state: s, say: null };
      if (s.light === 'out') return no(s, 'You cannot make out the keys.');
      const rung = (s.rung.length >= 3 ? '' : s.rung) + String(m.i);
      if (rung === PRICE) return ok(put(put(flag({ ...s, rung }, 'till'), 'dark-key', 'bag'), 'winder', 'bag'), '$4.75. Ching! The drawer shoots out. There is no money in it, only a small key on a tag that says “DARKROOM”, and a little winding key.', 'change');
      if (rung.length === 3) return { state: { ...s, rung }, say: `$${rung[0]}.${rung.slice(1)}. The till gives a dull clunk. The drawer stays shut.`, fx: 'empty' };
      return ok({ ...s, rung }, null);
    }
    case 'shape': {
      if (s.room !== 'shop' || has(s, 'lock-shapes')) return { state: s, say: null };
      if (s.light === 'out') return no(s, 'You cannot make out the shapes.');
      const next = { ...s, shapes: s.shapes.map((n, i) => (i === m.i ? (n + 1) % SHAPES.length : n)) };
      if (!next.shapes.every((n, i) => SHAPES[n] === TRAIL[i])) return ok(next, null);
      return ok(flag(next, 'lock-shapes'), `Fish, star, house, heart. The bolt with the four wheels slides back. ${left(flag(next, 'lock-shapes'))}`, 'change');
    }
    case 'letter': {
      if (s.room !== 'shop' || has(s, 'lock-word')) return { state: s, say: null };
      if (s.light === 'out') return no(s, 'You cannot make out the letters.');
      const next = { ...s, letters: s.letters.map((n, i) => (i === m.i ? (n + 1) % (LETTERS[i]?.length ?? 1) : n)) };
      if (wordNow(next) !== WORD) return ok(next, null);
      return ok(flag(next, 'lock-word'), `ELOPE. The bolt with the letters slides back. ${left(flag(next, 'lock-word'))}`, 'change');
    }
    case 'use':
      if (m.item && !s.bag.includes(m.item)) return { state: s, say: null };
      return use(s, m.spot, m.item);
  }
}

const left = (s: DarkroomState): string => ['', 'One lock left.', 'Two locks left.'][locksLeft(s)] ?? '';

function join(s: DarkroomState, a: Thing, b: Thing): Result {
  if (!s.bag.includes(a) || !s.bag.includes(b) || a === b) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  const lines: Record<string, string> = {
    'neg-her+neg-him': 'You lay one glass on the other and hold them up together. For the first time the two of them are in one picture, side by side. The marks on the wall behind them run together too, into something; but it is far too small to read.',
    'coffee+soda': 'Not in the coffee pot. Somebody might drink it.',
    'holder+knife': 'The holder is shut tight, to keep the light out. You leave it shut.',
    'lens+neg-her': 'Through the lens she is a little bigger. It would take a proper machine to make her big enough.',
    'lens+neg-him': 'Through the lens he is a little bigger. It would take a proper machine to make him big enough.',
  };
  return no(s, lines[pair] ?? null);
}

const ROOM_OF: Partial<Record<Spot, RoomId>> = {
  'front-door': 'shop', keyhole: 'shop', portraits: 'shop', 'empty-frame': 'shop', ledger: 'shop', 'price-list': 'shop', till: 'shop', window: 'shop', pane: 'shop', coffee: 'shop',
  'dark-door': 'studio', backdrop: 'studio', roll: 'studio', chair: 'studio', birdie: 'studio', camera: 'studio', lens: 'studio', holder: 'studio', timer: 'studio', shutter: 'studio', notice: 'studio', board: 'studio', 'wrong-board': 'studio',
};

const CANT_SEE = 'It is too dark to see what you are doing.';

function use(s: DarkroomState, spot: Spot, item?: Thing): Result {
  if (spot !== 'switch' && (ROOM_OF[spot] ?? 'dark') !== s.room) return { state: s, say: null };
  const dark = s.light === 'out';
  switch (spot) {
    case 'switch':
      return no(s, 'A switch with three places: white, red, and out. The same one is in every room, and they all work together.');

    // ---- The shop ----
    case 'front-door':
      return no(s, `The front door, locked three times over. A big keyhole. Four wheels with little shapes on them. Five wheels with letters. ${left(s)}`.trim());
    case 'keyhole':
      if (has(s, 'lock-key')) return empty(s, 'This one is open.');
      if (item === 'front-key') return ok(flag(put(s, 'front-key', 'gone'), 'lock-key'), `The big key turns with a thud. ${left(flag(s, 'lock-key'))}`, 'change');
      if (item) return tried(s, item, 'the keyhole');
      return no(s, 'A big old keyhole. Somebody has locked it and taken the key away.');
    case 'portraits':
      if (dark) return no(s, CANT_SEE);
      if (item) return tried(s, item, 'the portraits');
      return no(s, 'Portraits of two people, all over the wall: her by the sea, him with a dog, her laughing, him asleep. They kept this studio together. There is not one picture of the two of them, because one of them was always behind the camera.');
    case 'empty-frame':
      if (item) return tried(s, item, 'the empty frame');
      return no(s, 'The best frame of all, right in the middle, and there is nothing in it. On the brass plate it says: “The two of us.”');
    case 'ledger':
      if (dark) return no(s, CANT_SEE);
      if (item) return tried(s, item, 'the order book');
      return no(s, 'The order book. The last line, in a hurry: “Two portraits, his and hers, same wall, BY MOONLIGHT. For her father, who says no. Still to be rung up.”');
    case 'price-list':
      if (dark) return no(s, CANT_SEE);
      if (item) return tried(s, item, 'the price list');
      return no(s, s.light === 'red' ? 'The red paint has vanished into the red light, and there are the prices. In the garden, $2.50. By the sea, $3.25. By moonlight, $4.75. On horseback, $8.00.' : 'The price list. In the garden, by the sea, by moonlight, on horseback. Somebody in a temper has gone over every single price with a brush full of red paint.');
    case 'till':
      if (has(s, 'till')) return empty(s, 'The drawer hangs open, and there is nothing in it.');
      if (item) return tried(s, item, 'the till');
      return no(s, 'The till, shut tight. It is the kind that opens its drawer only when a sale is rung up, and only at a price it knows.');
    case 'window':
      if (item && item !== 'knife') return tried(s, item, 'the window');
      return no(s, where(s, 'neg-him') === 'start' ? 'The shop window, shuttered on the outside. They were always short of money: it has been mended with whatever glass was lying about. One of the panes is much darker than the others.' : 'The shop window, shuttered on the outside, with one pane missing.');
    case 'pane':
      if (where(s, 'neg-him') !== 'start') return empty(s, 'A gap, and the back of a shutter.');
      if (item === 'knife') return ok(put(s, 'neg-him', 'bag'), 'You run the thin knife round the old putty, and the dark pane comes out whole. It never was window glass. It is a negative: a man in a pale suit, only everything that should be white is black, and everything black is white.');
      if (item) return tried(s, item, 'the dark pane');
      if (dark) return no(s, CANT_SEE);
      return no(s, 'A smoky gray pane, held in by old putty. There is something in the glass. If you get your head just so, it is a man: but his face is black, his hair is white, and there are pale scratches on the wall behind him.');
    case 'coffee':
      if (where(s, 'coffee') !== 'start') return empty(s, 'A little stove, stone cold.');
      if (item) return tried(s, item, 'the stove');
      return ok(put(s, 'coffee', 'bag'), 'A pot of coffee, for customers who had to wait. It has been waiting a good deal longer than they did. It is cold, and black as tar.');

    // ---- The studio ----
    case 'dark-door':
      if (has(s, 'dark-door')) return { state: s, say: null };
      if (item === 'dark-key') return ok(flag(put(s, 'dark-key', 'gone'), 'dark-door'), 'The small key turns. The darkroom door opens, and a sharp brown smell comes out.', 'change');
      if (item) return tried(s, item, 'the darkroom door');
      return no(s, 'The door of the darkroom. Locked. A card on it says: “RED LIGHT ONLY! Glass and paper are ruined by any other.”');
    case 'notice':
      if (dark) return no(s, CANT_SEE);
      return no(s, '“SITTERS WILL KEEP STILL. The plate sees everything that happens while the shutter is open, and puts it all in one picture.”');
    case 'roll': {
      if (item) return tried(s, item, 'the cord');
      const drop = DROPS[(DROPS.indexOf(s.drop) + 1) % DROPS.length] as Drop;
      return ok({ ...s, drop }, { garden: 'You pull the cord. The garden rolls down.', moon: 'You pull the cord. The garden rolls up, and behind it hangs a paper moon in a painted sky.', plain: 'You pull the cord. The moon rolls up, and behind it is a plain white sheet.' }[drop], 'change');
    }
    case 'backdrop':
      if (item) return tried(s, item, 'the backdrop');
      if (dark) return no(s, CANT_SEE);
      return no(s, { garden: 'A painted garden, with a painted gate. The paint is coming off the roses.', moon: 'A paper moon in a painted sky. There are chalk strokes all over the wall of the painted house, some rubbed half away. They do not seem to be anything.', plain: 'A plain white sheet. There is nothing on it at all. You look closely, and then more closely.' }[s.drop]);
    case 'chair':
      return no(s, 'The chair for the sitter. It has a little iron clamp at the back, to hold people’s heads still.');
    case 'birdie':
      return birdie(s, item);
    case 'camera':
      if (item === 'holder' || item === 'lens') return use(s, item, item);
      if (item) return tried(s, item, 'the camera');
      return no(s, 'The studio camera, as big as a cupboard. It points at the backdrop. In front is the lens, at the back is the place for the plate, on top is a lever, and there is a rubber bulb to open the shutter.');
    case 'lens':
      if (item === 'lens') return ok(put(s, 'lens', 'camera'), 'You screw the lens back into the camera.');
      if (where(s, 'lens') !== 'camera') return item ? tried(s, item, 'the camera') : no(s, 'A round hole in the front of the camera, with a screw thread.');
      if (item) return tried(s, item, 'the lens');
      return ok(put(s, 'lens', 'bag'), 'The lens unscrews, and comes away in your hand. It is heavy brass, and quite plain: a piece like this would fit more than one machine.');
    case 'holder':
      if (item === 'holder') return ok(put(s, 'holder', 'camera'), `You slide the plate holder into the back of the camera. ${s.plate === 'fresh' ? 'It is ready.' : s.plate === 'empty' ? 'There is no plate in it.' : 'Its tag still says USED.'}`);
      if (where(s, 'holder') !== 'camera') return item ? tried(s, item, 'the back of the camera') : no(s, 'A slot in the back of the camera, for a plate holder.');
      if (item) return tried(s, item, 'the plate holder');
      return ok(put(s, 'holder', 'bag'), used(s.plate) ? `You slide the plate holder out of the camera. A tag on it says USED.${s.plate === 'her' ? ' Somebody took a picture, long ago, and never saw it.' : ''} It is light-tight: whatever is on the plate is safe as long as it stays shut.` : `You slide the plate holder out of the camera. ${s.plate === 'fresh' ? 'It is loaded.' : 'It is empty.'}`);
    case 'timer':
      if (item) return tried(s, item, 'the lever');
      return ok({ ...s, long: !s.long }, s.long ? 'You push the lever to BLINK. The shutter will open and close in an instant.' : 'You push the lever to LONG. The shutter will stay open as long as you hold the bulb.', 'change');
    case 'shutter':
      return item ? tried(s, item, 'the rubber bulb') : expose(s);
    case 'board':
      if (has(s, 'board')) return empty(s, 'A hollow under the floor, with nothing in it but dust.');
      if (item === 'knife') return ok(put(flag(s, 'board'), 'front-key', 'bag'), 'The knife goes in, and the board comes up as if it had been waiting. In the hollow underneath lies a big old key.');
      if (item) return tried(s, item, 'the floorboard');
      return no(s, has(s, 'saw-writing') ? 'This is the one in the picture. It is tight. Your fingernails are no use.' : 'A floorboard. You cannot get your fingernails under it.');
    case 'wrong-board':
      if (item === 'knife') return empty(s, 'You try the knife under the edge. This board is nailed down hard.');
      if (item) return tried(s, item, 'the floorboard');
      return no(s, 'A floorboard. You cannot get your fingernails under it.');

    // ---- The darkroom ----
    case 'trays':
      return trays(s, item);
    case 'developer':
      return empty(s, 'A big brown bottle marked DEVELOPER. Empty, to the last drop.');
    case 'soda':
      if (where(s, 'soda') !== 'start') return empty(s, 'A clean ring on the dusty shelf.');
      return ok(put(s, 'soda', 'bag'), 'A tin of washing soda. Somebody has written on the lid: “One spoon. For pictures, NOT for cups.”');
    case 'knife':
      if (where(s, 'knife') !== 'start') return empty(s, 'Brushes, and a dried-up inkwell.');
      return ok(put(s, 'knife', 'bag'), 'A thin flat knife, for scratching spots off negatives. The blade is like paper.');
    case 'plates':
      if (item === 'holder') {
        if (used(s.plate)) return no(s, 'There is a used plate in the holder. That wants developing first.');
        if (s.plate === 'fresh') return no(s, 'The holder is loaded already.');
        if (s.light === 'white') return no(s, 'You have your thumb on the lid, and stop. One look at this light, and every plate in the box would be ruined.');
        if (dark) return no(s, 'You would only drop them. You need some light, of the right kind.');
        return ok({ ...s, plate: 'fresh' }, 'By the red light you slip a fresh glass plate into the holder, and shut it tight.');
      }
      if (item) return tried(s, item, 'the box of plates');
      return no(s, 'A box of glass plates, never used. “Open in RED LIGHT only. Does not see red.”');
    case 'paper':
      if (where(s, 'paper') === 'bag' || where(s, 'print') === 'bag') return no(s, 'You have a sheet already.');
      if (item) return tried(s, item, 'the box of paper');
      if (s.light === 'white') return no(s, 'You have your thumb on the lid, and stop. One look at this light, and the whole box would turn black.');
      if (dark) return no(s, 'You would never find the right side of it. You need some light, of the right kind.');
      return ok(put(s, 'paper', 'bag'), 'By the red light you take one sheet out of the box. It is perfectly blank. Whatever light falls on it will stay on it, but you will not see it until it has been developed.');
    case 'enlarger':
    case 'carrier':
    case 'enlarger-lens':
    case 'easel':
      return enlarger(s, spot, item);
    case 'prints':
      return no(s, 'A line across the room, with pictures pegged up to dry.');
    case 'print-dog':
      return dark ? no(s, CANT_SEE) : no(s, 'A little girl, sharp as a pin; and where her dog must have been, a long pale smear, right across the picture and back again. On the edge: “He WOULD chase the birdie.”');
    case 'print-freckles':
      return dark ? no(s, CANT_SEE) : no(s, 'One man, twice. In the painted miniature his cheeks are smooth and pink. In the photograph they are covered with dark freckles. On the edge: “He swore he never had any! The plate sees what we do not.”');
    case 'print-breakfast':
      return dark ? no(s, CANT_SEE) : no(s, 'A picture of him in his shirtsleeves, all in browns. On the edge: “Sunday. No developer, and the shops all shut. Used my breakfast and a spoon from the tin. He is furious. It came out beautifully.”');
    case 'print-trail':
      if (!has(s, 'saw-trail')) return { state: s, say: null };
      return dark ? no(s, CANT_SEE) : no(s, 'What the birdie wrote on the dark, in one long line of light: a fish, a star, a house and a heart.');
    case 'print-writing':
      if (!has(s, 'saw-writing')) return { state: s, say: null };
      return dark ? no(s, CANT_SEE) : no(s, 'On the sheet that looked so clean there is a drawing: seven floorboards in a row, and a small heart on the fifth.');
    case 'print-photo':
      if (!has(s, 'photo')) return { state: s, say: null };
      return dark ? no(s, CANT_SEE) : no(s, 'The two of them, side by side at last, in front of one wall. Half the strokes were behind her, and half behind him. Together they say: ELOPE.');
  }
}

function birdie(s: DarkroomState, item?: Thing): Result {
  if (!has(s, 'winder-in')) {
    if (item === 'winder') return ok({ ...flag(put(s, 'winder', 'gone'), 'winder-in'), birdie: true }, s.light === 'out' ? BIRDIE_DARK : 'The little key fits. You wind, and the brass birdie leaps off its perch on the end of its wire and darts about, far too fast to follow. There is a tiny lamp in its beak.', 'change');
    if (item) return tried(s, item, 'the birdie');
    return no(s, '“Watch the birdie!” A little brass bird on a long springy wire, to make children look at the camera. It has run down, and there is a square hole in its side for a winding key.');
  }
  if (item) return tried(s, item, 'the birdie');
  if (s.birdie) return ok({ ...s, birdie: false }, 'You catch the birdie and set it back on its perch.', 'change');
  return ok({ ...s, birdie: true }, s.light === 'out' ? BIRDIE_DARK : 'You wind the birdie up. Off it goes, always the same way round, far too fast to follow.', 'change');
}
const BIRDIE_DARK = 'Off it goes. In the dark there is nothing to see but the tiny lamp in its beak: one bright dot, tearing about as if it were writing something. It is much too quick to read.';

/** Squeezing the bulb. What comes out on the plate is what the plate really saw. */
function expose(s: DarkroomState): Result {
  if (where(s, 'lens') !== 'camera') return no(s, 'You squeeze the bulb. Without its lens the camera is only a large box.');
  if (where(s, 'holder') !== 'camera' || s.plate === 'empty') return no(s, 'You squeeze the bulb. Click. There is no plate in the camera, so nobody will ever know what it saw.');
  if (used(s.plate)) return no(s, 'You stop with your hand on the bulb. The plate in there is marked USED. A second picture would land right on top of the first.');
  const plate: Picture = s.light === 'white' ? (s.long ? 'white' : s.drop === 'plain' ? 'writing' : s.drop) : s.light === 'out' && s.birdie ? (s.long ? 'trail' : 'dot') : 'black';
  const how = s.long ? 'You squeeze the bulb, and hold it, and count slowly to twenty, and let go.' : 'You squeeze the bulb. Click.';
  return ok({ ...s, plate }, `${how} Whatever was there to see is on the plate now. The tag flips over to USED.`, 'flash');
}

const CAME_OUT: Record<Picture, string> = {
  her: 'Slowly, in the brown bath, somebody comes up out of the glass: a woman in a hat. But her face is dark and her hair is white, and her black dress shines like snow. It is a negative. Behind her, on the wall of the painted house, are some broken strokes of chalk, like pieces of something.',
  trail: 'Slowly a line comes up on the glass: one single line, without a break. It is everything the birdie did in the dark, all at once: a fish, a star, a house, a heart. You peg it up on the line to dry.',
  writing: 'The sheet comes up on the glass; and it was not empty. Somebody has drawn on it with something the eye cannot see: seven floorboards in a row, and a small heart on the fifth. You peg it up on the line to dry.',
  garden: 'The painted garden comes up, with an empty chair in front of it. It is a good picture of nobody. You wash the plate off.',
  moon: 'The paper moon comes up, and the empty chair. It is a good picture of nobody. You wash the plate off.',
  dot: 'Nothing but black, and one tiny dot of light. Wherever the birdie was in that instant, that is all the plate saw. You wash it off.',
  black: 'Nothing comes up. There was no light in front of the camera that a plate can see. You wash it off.',
  white: 'It goes solid white from edge to edge. Too much light, for far too long. You wash it off.',
};

function trays(s: DarkroomState, item?: Thing): Result {
  if (item === 'coffee' || item === 'soda') {
    const next = flag(put(s, item, 'gone'), item === 'coffee' ? 'tray-coffee' : 'tray-soda');
    if (developerReady(next)) return ok(next, `${item === 'coffee' ? 'You pour the cold coffee into the first tray, on top of the soda' : 'You shake a spoonful of washing soda into the coffee in the first tray'}. It fizzes, and settles, and smells terrible. It smells exactly like this room.`, 'change');
    return ok(next, item === 'coffee' ? 'You pour the cold coffee into the first tray. It looks at home there. It is not quite the smell, though: something is missing.' : 'You shake a spoonful of washing soda into the first tray. It lies there, dry and white. It wants something to dissolve in.', 'change');
  }
  if (item === 'holder' || item === 'print') {
    if (item === 'holder' && !used(s.plate)) return no(s, s.plate === 'fresh' ? 'This plate has not seen anything yet.' : 'The holder is empty.');
    if (!developerReady(s)) return no(s, 'The first tray is the developer, and there is none. Without it the picture stays asleep.');
    if (s.light === 'white') return no(s, 'Not in this light. The moment you opened it, the picture would be gone for good.');
    if (s.light === 'out') return no(s, 'You would have no way of knowing when to take it out. You need some light, of the right kind.');
    if (item === 'print') return ok(flag(put(s, 'print', 'gone'), 'photo'), 'You slide the paper under, and wait. A hat comes up; then a moustache; and then the two of them, side by side, in one picture, as nobody has ever seen them. Behind them the broken strokes have joined up into letters: ELOPE. You peg it up on the line to dry.', 'change');
    const plate = s.plate as Picture;
    let next: DarkroomState = { ...s, plate: 'empty' };
    if (plate === 'her') next = put(next, 'neg-her', 'bag');
    if (plate === 'trail') next = flag(next, 'saw-trail');
    if (plate === 'writing') next = flag(next, 'saw-writing');
    return ok(next, CAME_OUT[plate], 'change');
  }
  if (item) return tried(s, item, 'the trays');
  if (developerReady(s)) return no(s, 'Three trays in a row: developer, water, fixer. The developer is made of coffee. Nobody need ever know.');
  if (has(s, 'tray-coffee')) return no(s, 'Three trays in a row. There is cold coffee in the first one, and it is not doing anything yet.');
  return no(s, 'Three trays in a row: developer, water, fixer. The second and the third are full. The first has dried out, and left a brown crust, and a ring the size of a cup. It smells of breakfast.');
}

function enlarger(s: DarkroomState, spot: Spot, item?: Thing): Result {
  const glass = inEnlarger(s);
  const lens = where(s, 'lens') === 'enlarger';
  if (item === 'lens') return ok(put(s, 'lens', 'enlarger'), 'The lens from the camera screws into the enlarger as if it had been made for it. They only ever had the money for one.');
  if (item === 'neg-her' || item === 'neg-him') {
    const next = put(s, item, 'enlarger');
    return ok(next, glass.length ? 'You slide the second glass in on top of the first. The two of them are side by side in there now, in front of one wall.' : `You slide the negative of ${item === 'neg-her' ? 'her' : 'him'} into the enlarger. There is room in there for another.`);
  }
  if (item === 'paper') {
    if (!lens) return no(s, 'The enlarger has no lens. The picture would be nothing but fog.');
    if (!glass.length) return no(s, 'There is nothing in the enlarger to make a picture of.');
    if (s.light === 'white') return no(s, 'Not in this light. The paper would turn black from edge to edge.');
    if (s.light === 'out') return no(s, 'You would never get it straight. You need some light, of the right kind.');
    if (glass.length === 1) return no(s, `On the board below, large and clear, stands ${glass[0] === 'neg-her' ? 'she' : 'he'}, all alone, in front of a wall covered with broken strokes. They are only half of something. You keep your paper.`);
    return ok(put(put(s, 'paper', 'gone'), 'print', 'bag'), 'You lay the paper on the board, and let the light fall through both pieces of glass at once: count of ten, and off. The paper is as blank as before. It knows something now, all the same.', 'flash');
  }
  if (item) return tried(s, item, 'the enlarger');
  if (spot === 'enlarger-lens' && lens) return ok(put(s, 'lens', 'bag'), 'You unscrew the lens from the enlarger.');
  if (spot === 'carrier' && glass.length) return ok(put(s, glass.at(-1) as Thing, 'bag'), `You slide the negative of ${glass.at(-1) === 'neg-her' ? 'her' : 'him'} back out of the enlarger.`);
  if (spot === 'enlarger-lens') return no(s, 'A round hole with a screw thread, where the enlarger ought to have a lens.');
  if (spot === 'carrier') return no(s, 'A slot for a glass negative. It is wide enough to take two.');
  if (spot === 'easel') return no(s, 'A white board under the enlarger. This is where the paper goes.');
  return no(s, `An enlarger: light goes in at the top, through a glass negative, and throws a big picture on the board below. ${lens ? '' : 'It has no lens. '}${glass.length ? '' : 'There is no negative in it.'}`.trim());
}

/** An item tried on something it has nothing to do with. */
function tried(s: DarkroomState, item: Thing, on: string): Result {
  return empty(s, `You try the ${thingName(s, item)} on ${on}. Nothing comes of it.`);
}

// ---------------------------------------------------------------------------
// Hints. `nextStep` knows one sure way on from anywhere she can get to;
// tests/darkroom.test.ts wanders at random and then follows it out.

export interface Step {
  key: string;
  /** A nudge, a fuller hint, and exactly what to do. */
  say: [string, string, string];
  move: Move;
}

export function nextStep(s: DarkroomState): Step | null {
  if (s.won) return null;
  const use_ = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
  const towards = (room: RoomId): Move => ({ type: 'go', to: WAYS[s.room].includes(room) ? room : 'studio' });
  /** The right room and the right light first; then the move. */
  const step = (key: string, room: RoomId, move: Move, say: [string, string, string], light?: Light | 'not-out'): Step => {
    const want = light === 'not-out' ? (s.light === 'out' ? 'white' : undefined) : light;
    const m: Move = s.room !== room ? towards(room) : want && want !== s.light ? { type: 'light', to: NEXT_LIGHT[s.light] } : move;
    return { key, say, move: m };
  };

  // ---- Into the darkroom ----
  if (!has(s, 'till')) {
    const say: [string, string, string] = ['The till opens for a price it knows, and the order book has one sale still to be rung up. Somebody has painted over all the prices, in red.', 'The light switch has a red setting. Look at the price list by red light.', 'By red light the list says $4.75 for “By moonlight”. Press 4, 7 and 5 on the till.'];
    const good = s.rung.length < 3 && PRICE.startsWith(s.rung) ? s.rung.length : 0;
    // A wrong start has to be rung through to the end before a new one.
    if (good === 0 && s.rung.length && s.rung.length < 3) return step('till', 'shop', { type: 'press', i: 0 }, say, 'not-out');
    return step('till', 'shop', { type: 'press', i: Number(PRICE[good]) }, say, 'not-out');
  }
  if (!has(s, 'dark-door')) return step('dark-door', 'studio', use_('dark-door', 'dark-key'), ['The small key from the till has a tag on it.', 'It belongs to the darkroom, at the far end of the studio.', 'Use the small key on the darkroom door.']);

  // ---- Something to develop with ----
  if (!developerReady(s)) {
    const say: [string, string, string] = ['Nothing can be developed without developer, and the bottle is empty. They have run out before. What did they do then?', 'One of the pictures on the drying line was made with “my breakfast and a spoon from the tin”. The dry tray has a ring in it the size of a cup.', 'Take the cold coffee from the shop and the washing soda from the shelf in the darkroom, and put both into the trays.'];
    if (!has(s, 'tray-coffee')) return where(s, 'coffee') === 'start' ? step('developer', 'shop', use_('coffee'), say) : step('developer', 'dark', use_('trays', 'coffee'), say);
    return where(s, 'soda') === 'start' ? step('developer', 'dark', use_('soda'), say) : step('developer', 'dark', use_('trays', 'soda'), say);
  }
  /** Develops whatever used plate there is. */
  const develop = (key: string, say: [string, string, string]): Step => (where(s, 'holder') === 'camera' ? step(key, 'studio', use_('holder'), say) : step(key, 'dark', use_('trays', 'holder'), say, 'red'));
  if (s.plate === 'her') return develop('her', ['There is a plate in the studio camera, and its tag says USED. Somebody took a picture and never saw it.', 'Take it to the darkroom. Glass and paper can only be opened in red light.', 'Take the plate holder from the back of the camera, switch to red light, and use it on the trays in the darkroom.']);

  /** Takes a new picture: the lens on, a fresh plate in, the stage set, and the bulb. */
  const take = (key: string, say: [string, string, string], set: { light: Light; long: boolean; drop?: Drop; birdie?: boolean }): Step => {
    if (used(s.plate)) return develop(key, say);
    if (where(s, 'lens') === 'enlarger') return step(key, 'dark', use_('enlarger-lens'), say);
    if (s.plate === 'empty') return where(s, 'holder') === 'camera' ? step(key, 'studio', use_('holder'), say) : step(key, 'dark', use_('plates', 'holder'), say, 'red');
    if (where(s, 'lens') === 'bag') return step(key, 'studio', use_('lens', 'lens'), say);
    if (where(s, 'holder') === 'bag') return step(key, 'studio', use_('holder', 'holder'), say);
    if (set.drop && s.drop !== set.drop) return step(key, 'studio', use_('roll'), say);
    if (set.birdie && !has(s, 'winder-in')) return step(key, 'studio', use_('birdie', 'winder'), say);
    if (set.birdie && !s.birdie) return step(key, 'studio', use_('birdie'), say);
    if (s.long !== set.long) return step(key, 'studio', use_('timer'), say);
    return step(key, 'studio', use_('shutter'), say, set.light);
  };

  // ---- The four shapes ----
  if (!has(s, 'lock-shapes')) {
    const say: [string, string, string] = ['One of the locks has four shapes on it. Something in the studio always flies the same way round, much too fast to follow. Who could follow it?', '“The plate sees everything that happens while the shutter is open, and puts it all in one picture.” The birdie has a tiny lamp in its beak, so let that be the only light.', 'Load a fresh plate by red light and put it in the camera. Wind the birdie, push the lever to LONG, switch the light out, and squeeze the bulb. Develop the plate by red light. It shows a fish, a star, a house and a heart.'];
    if (!has(s, 'saw-trail')) return take('shapes', say, { light: 'out', long: true, birdie: true });
    const i = s.shapes.findIndex((n, k) => SHAPES[n] !== TRAIL[k]);
    return step('shapes', 'shop', { type: 'shape', i }, say, 'not-out');
  }

  // ---- The big key ----
  if (!has(s, 'lock-key')) {
    const say: [string, string, string] = ['One of the backdrops looks like a plain white sheet. Look at the man with the freckles, on the drying line, and think again.', '“The plate sees what we do not.” Take a picture of the plain white sheet, in white light.', 'Pull the cord until the plain sheet is down. With a fresh plate in the camera, white light and the lever on BLINK, squeeze the bulb, and develop it by red light. It shows the fifth floorboard of the studio. Lift that with the thin knife.'];
    if (where(s, 'front-key') === 'bag') return step('key', 'shop', use_('keyhole', 'front-key'), say);
    if (!has(s, 'saw-writing')) return take('key', say, { light: 'white', long: false, drop: 'plain' });
    if (where(s, 'knife') === 'start') return step('key', 'dark', use_('knife'), say);
    return step('key', 'studio', use_('board', 'knife'), say);
  }

  // ---- The word ----
  const say: [string, string, string] = ['The last lock wants a word. The order book speaks of two portraits, his and hers, in front of the same wall. You have found hers.', 'Now that you know what a negative looks like, look at the shop window again. Then get the two of them into one picture: the enlarger has room for two, but it has no lens. Where is there one?', 'Cut the dark pane out of the shop window with the thin knife. Screw the camera’s lens into the enlarger and put in both negatives. By red light, take a sheet of paper, use it on the enlarger, and develop it in the trays. The word is ELOPE.'];
  if (has(s, 'photo')) {
    const i = s.letters.findIndex((n, k) => LETTERS[k]?.[n] !== WORD[k]);
    return step('word', 'shop', { type: 'letter', i }, say, 'not-out');
  }
  if (where(s, 'print') === 'bag') return step('word', 'dark', use_('trays', 'print'), say, 'red');
  if (where(s, 'neg-him') === 'start') return where(s, 'knife') === 'start' ? step('word', 'dark', use_('knife'), say) : step('word', 'shop', use_('pane', 'knife'), say);
  if (where(s, 'lens') === 'camera') return step('word', 'studio', use_('lens'), say);
  if (where(s, 'lens') === 'bag') return step('word', 'dark', use_('enlarger', 'lens'), say);
  for (const t of ['neg-her', 'neg-him'] as Thing[]) if (where(s, t) === 'bag') return step('word', 'dark', use_('enlarger', t), say);
  if (where(s, 'paper') !== 'bag') return step('word', 'dark', use_('paper'), say, 'red');
  return step('word', 'dark', use_('enlarger', 'paper'), say, 'red');
}
