// The Clockmaker's House: its rules.
//
// One idea runs through it: the great clock in the hall does not tell the hour,
// it sets it. The whole house is at whatever hour its hand points to. The day
// starts at midnight, and what she does at one hour shows at every later one,
// never at an earlier one (`since`, `put`). What she carries goes with her.
//
// The thread: the front door's two bolts are drawn by the clock's two figures,
// she by day and he by night, so it only opens if they are out together.
// docs/clockmakers-house.md tells the whole route (it gives everything away).

export const HOUSE_TITLE = "The Clockmaker's House";
/** Change this when the house changes: a house saved before then starts again. */
export const HOUSE_VERSION = 3;

export const MIDNIGHT = 0;
export const MORNING = 1;
export const NOON = 2;
export const EVENING = 3;
export type Hour = 0 | 1 | 2 | 3;

export type RoomId = 'hall' | 'workshop' | 'garden' | 'attic';
export type Thing = 'arrow' | 'string' | 'horn' | 'lens' | 'lantern' | 'moon' | 'candle' | 'turps' | 'bride';
/** Where a thing is. 'start' is where it was found; 'gone' is used up. */
export type Place = 'start' | 'bag' | 'gone' | 'portrait' | 'clock' | 'cord' | 'gun' | 'night' | 'sun' | 'stick' | 'rail';
export type Mark = 'shot' | 'upper' | 'lower' | 'powder' | 'fired' | 'tieWeight' | 'tieRing' | 'burn' | 'clean' | 'panel';

export type Spot =
  | 'dial' | 'moon-hollow' | 'sun-picture' | 'notch' | 'rail-hers' | 'rail-his' | 'door' | 'weight' | 'ring' | 'portrait' | 'stick' | 'lantern' | 'hall-window' | 'cat'
  | 'cabinet' | 'lens' | 'turps' | 'horn' | 'cushion' | 'bench' | 'clocks'
  | 'arrow' | 'finger' | 'string' | 'cupid' | 'bed' | 'gun' | 'lens-arm' | 'touch-hole' | 'glass-roof' | 'night-cat'
  | 'mobile' | 'shadow' | 'panel' | 'wrong-panel' | 'candle' | 'round-window' | 'dress' | 'mold';

export type Move =
  | { type: 'use'; spot: Spot; item?: Thing }
  | { type: 'join'; a: Thing; b: Thing }
  | { type: 'hour'; to: Hour }
  | { type: 'go'; to: RoomId }
  | { type: 'dial'; i: number }
  | { type: 'turn'; i: number };

/** Something to see or hear besides the words. */
export type Effect = 'shot' | 'bang' | 'hour' | 'won' | 'no' | 'empty';

export interface HouseState {
  version: number;
  room: RoomId;
  hour: Hour;
  bag: Thing[];
  at: Partial<Record<Thing, Place>>;
  /** The hour each thing was put where it is: it is there from then on. */
  put: Partial<Record<Thing, Hour>>;
  /** The earliest hour from which something she did shows. */
  since: Partial<Record<Mark, Hour>>;
  /** The lantern is burning. */
  lit: boolean;
  /** The flowers on the cabinet: left, top, right, bottom. */
  dials: number[];
  /** How each hanging piece is turned, in quarter turns; 0 is right. */
  pieces: number[];
  won: boolean;
}

export interface Result {
  state: HouseState;
  say: string | null;
  fx?: Effect;
}

/** The flowers in the bed, and on the cabinet. Only four of them ever open. */
export const FLOWERS = ['tulip', 'trumpet', 'daisy', 'poppy', 'bell', 'primrose', 'moonflower'] as const;
export type Flower = (typeof FLOWERS)[number];
/** Which flower is open at each hour. */
export const OPEN_AT: Record<Hour, number> = { 0: 6, 1: 1, 2: 3, 3: 5 };
/** Left, top, right, bottom: as sunrise, sun, sunset and moon stand on the great clock. */
export const DIAL_ANSWER = [OPEN_AT[MORNING], OPEN_AT[NOON], OPEN_AT[EVENING], OPEN_AT[MIDNIGHT]];

export const THING_NAMES: Record<Thing, string> = {
  arrow: 'brass arrow',
  string: 'bowstring',
  horn: 'little horn',
  lens: "clockmaker's lens",
  lantern: 'lantern',
  moon: 'silver dish',
  candle: 'heavy candle',
  turps: 'bottle and rag',
  bride: 'little porcelain woman',
};

export function newHouse(): HouseState {
  return { version: HOUSE_VERSION, room: 'hall', hour: EVENING, bag: [], at: {}, put: {}, since: {}, lit: false, dials: [0, 2, 4, 0], pieces: [1, 2, 3], won: false };
}

export const where = (s: HouseState, t: Thing): Place => s.at[t] ?? 'start';
/** Has this been done, as far as the hour it is now can tell? */
export const shows = (s: HouseState, m: Mark, hour: Hour = s.hour): boolean => (s.since[m] ?? 9) <= hour;
/** Is this thing in that place, at this hour? */
export const isAt = (s: HouseState, t: Thing, place: Place, hour: Hour = s.hour): boolean => where(s, t) === place && (s.put[t] ?? 0) <= hour;
export const clockGoes = (s: HouseState): boolean => where(s, 'arrow') === 'clock';
export const eclipse = (s: HouseState): boolean => s.hour === NOON && where(s, 'moon') === 'sun';
/** Her little door is open at noon, his at midnight, and both when the sun goes dark. */
export const hersOut = (s: HouseState): boolean => clockGoes(s) && s.hour === NOON;
export const hisOut = (s: HouseState): boolean => clockGoes(s) && (s.hour === MIDNIGHT || eclipse(s));
/** The cord is made fast at both ends, from this hour on. */
export const cordSince = (s: HouseState): number => Math.max(s.since.tieWeight ?? 9, s.since.tieRing ?? 9);
/** The weight sinks all day; tied to the hatch, it has pulled it open by the next hour. */
export const hatchOpen = (s: HouseState, hour: Hour = s.hour): boolean => cordSince(s) < hour;
/** How many hours the candle has burned: three is all of it. */
export const burned = (s: HouseState, hour: Hour = s.hour): number => (s.since.burn === undefined || hour < s.since.burn ? 0 : hour - s.since.burn);
export const shadowRight = (s: HouseState): boolean => s.pieces.every((p) => p === 0);
/** The workshop has no window: at midnight she needs a light. */
export const tooDark = (s: HouseState): boolean => s.room === 'workshop' && s.hour === MIDNIGHT && !(s.lit && s.bag.includes('lantern'));

export type CatSpot = 'drinking' | 'curled' | 'on-clock' | 'in-garden';
export function catAt(s: HouseState): CatSpot {
  if (s.hour === MIDNIGHT) return 'in-garden';
  if (shows(s, 'fired')) return 'on-clock';
  return s.hour === MORNING ? 'drinking' : 'curled';
}
/** The dish can be had once the cat is off it and has had its milk. */
export const dishFree = (s: HouseState): boolean => where(s, 'moon') === 'start' && catAt(s) === 'on-clock' && s.hour >= NOON;

const DIALS_DAY = (s: HouseState) => [0, 1, 2].every((i) => s.dials[i] === DIAL_ANSWER[i]);
const DIALS_ALL = (s: HouseState) => DIALS_DAY(s) && s.dials[3] === DIAL_ANSWER[3];

function take(s: HouseState, t: Thing): HouseState {
  const put = { ...s.put };
  delete put[t];
  return { ...s, at: { ...s.at, [t]: 'bag' }, put, bag: s.bag.includes(t) ? s.bag : [...s.bag, t] };
}
function place(s: HouseState, t: Thing, spot: Place, hour: Hour = s.hour): HouseState {
  return { ...s, at: { ...s.at, [t]: spot }, put: { ...s.put, [t]: hour }, bag: s.bag.filter((x) => x !== t) };
}
/** Marks something done from this hour on, or keeps the earlier hour it was already done at. */
function mark(s: HouseState, m: Mark, hour: Hour = s.hour): HouseState {
  return { ...s, since: { ...s.since, [m]: Math.min(hour, s.since[m] ?? 9) as Hour } };
}
function unmark(s: HouseState, ...ms: Mark[]): HouseState {
  const since = { ...s.since };
  for (const m of ms) delete since[m];
  return { ...s, since };
}

const BANG_HERE = 'The sun gathers in the glass to a white point. A thread of smoke. Then BANG: the whole garden rings, and somewhere in the house something with claws goes up a wall.';
const BANG_AWAY = 'BANG! Off in the garden something goes off like a cannon. Dust sifts down. Claws scrabble, and a gray streak goes straight up the front of the great clock.';

/** What happens by itself: the noon gun goes off; the two figures meet. */
function settle(res: Result): Result {
  let { state: s, say, fx } = res;
  if (s.hour === NOON && !eclipse(s) && shows(s, 'powder') && isAt(s, 'lens', 'gun') && !shows(s, 'fired')) {
    s = { ...mark(s, 'fired'), bag: s.bag.filter((t) => t !== 'horn'), at: { ...s.at, horn: 'gone' } };
    say = s.room === 'garden' ? BANG_HERE : BANG_AWAY;
    fx = 'bang';
  }
  if (!s.won && eclipse(s) && where(s, 'bride') === 'rail') {
    s = { ...s, won: true };
    say = 'The disc slides over the sun, and at noon the stars come out. Both little doors open. They roll toward each other along the rail, and for once neither has to leave.';
    fx = 'won';
  }
  return { state: s, say, fx };
}

/** Plays one move. A move that cannot be made from here changes nothing. */
export function play(s: HouseState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  return settle(apply(s, m));
}

function apply(s: HouseState, m: Move): Result {
  switch (m.type) {
    case 'go':
      return go(s, m.to);
    case 'hour':
      return turnTo(s, m.to);
    case 'dial': {
      if (s.room !== 'workshop' || tooDark(s)) return { state: s, say: null };
      const next = { ...s, dials: s.dials.map((d, i) => (i === m.i ? (d + 1) % FLOWERS.length : d)) };
      return openCabinet(next) ?? { state: next, say: null };
    }
    case 'turn':
      if (s.room !== 'attic') return { state: s, say: null };
      return { state: { ...s, pieces: s.pieces.map((p, i) => (i === m.i ? (p + 1) % 4 : p)) }, say: null };
    case 'join':
      return join(s, m.a, m.b);
    case 'use':
      if (m.item && !s.bag.includes(m.item)) return { state: s, say: null };
      return use(s, m.spot, m.item);
  }
}

function go(s: HouseState, to: RoomId): Result {
  const hub = s.room === 'hall' || to === 'hall';
  if (!hub || s.room === to) return { state: s, say: null };
  if (to === 'attic' && !hatchOpen(s)) return { state: s, say: RING_TEXT, fx: 'no' };
  const next = { ...s, room: to };
  return { state: next, say: tooDark(next) ? 'No window in here, and no moon. You can make out the doorway behind you and nothing else.' : null };
}

const HOUR_SAYS: Record<Hour, string> = {
  0: 'The light drains out of the house. Midnight. The little door on the left opens, and a small man in a blue coat comes out to look for someone.',
  1: 'The shadows swing round, long and cool. It is early morning, all through the house.',
  2: 'The light climbs the walls and stands straight up. It is noon. The little door on the right opens.',
  3: 'The light goes low and gold, and the shadows stretch. It is evening.',
};

function turnTo(s: HouseState, to: Hour): Result {
  if (s.room !== 'hall' || !clockGoes(s) || s.hour === to) return { state: s, say: null };
  if (to === MIDNIGHT && where(s, 'moon') !== 'night') return { state: s, say: 'The hand swings down to the empty hollow, finds nothing there to point at, and swings back up.', fx: 'no' };
  const next = { ...s, hour: to };
  let say = HOUR_SAYS[to];
  if (eclipse(next)) say = where(s, 'bride') === 'rail' ? say : 'The silver disc slides across the sun. At noon, the house goes dark, and the stars come out. Both little doors open. The small man rolls out to the middle, holds out his hand to an empty rail, and waits.';
  else if (to === NOON && where(s, 'bride') !== 'rail') say += ' Only a rail comes out, with nobody on it.';
  return { state: next, say, fx: 'hour' };
}

const RING_TEXT = 'You hang on the ring with your whole weight. The hatch gives an inch, and creeps back up the moment you tire. It wants something that pulls all day and never gets tired.';

function openCabinet(s: HouseState): Result | null {
  if (DIALS_ALL(s) && !shows(s, 'lower')) return { state: mark(mark(s, 'lower'), 'upper'), say: 'The fourth flower clicks home. At the bottom of the cabinet a drawer you took for a plain panel slides out.' };
  if (DIALS_DAY(s) && !shows(s, 'upper')) return { state: mark(s, 'upper'), say: 'Click, click, click. The little glass door comes open.' };
  return null;
}

function join(s: HouseState, a: Thing, b: Thing): Result {
  if (!s.bag.includes(a) || !s.bag.includes(b) || a === b) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  if (pair === 'lantern+lens') return lightLantern(s, true);
  if (pair === 'candle+lantern') return no(s, s.lit ? 'It is much too big to burn in your hands. It wants standing in something.' : 'The lantern is not lit.');
  if (pair === 'candle+lens') return no(s, 'You would be standing there holding it until it burned down. It wants a place of its own.');
  if (pair === 'horn+lens') return no(s, 'Black grains and a burning glass, in your own hands? Not like that.');
  if (pair === 'horn+lantern') return no(s, s.lit ? 'You think about it, and move the two of them a little farther apart.' : 'It burns oil, not this.');
  if (pair === 'arrow+string') return no(s, 'You have an arrow and a string, and no bow.');
  if (pair === 'lens+moon') return no(s, 'Through the lens you can see a tiny maker’s mark: a clock hand crossed with an arrow.');
  return no(s, null);
}

const no = (s: HouseState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: HouseState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: HouseState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** Fire without matches: noon sun through the lens, under the glass roof. */
function lightLantern(s: HouseState, inHand: boolean): Result {
  if (s.lit) return no(s, 'It is burning already.');
  if (s.room !== 'garden') return no(s, s.hour === NOON ? 'You hold the lens over the wick. There is no real sunlight in here to catch.' : 'You hold the lens over the wick. There is no sun here to speak of.');
  if (eclipse(s)) return no(s, 'The sun is hidden. The lens throws one small, cold ring of light.');
  if (s.hour === MIDNIGHT) return no(s, 'You gather the moonlight into a point on the wick. It is very pretty, and quite cold.');
  if (s.hour !== NOON) return no(s, 'You catch a spot of light on the wick. It warms, but the sun is too low to do more.');
  return ok({ ...s, lit: true }, inHand ? 'You tilt the lens until the sun is a white point on the wick. It smokes, glows, and takes. You have a piece of noon in a lantern.' : 'You hold the lantern under the lens on its brass arm. The wick smokes, glows, and takes. You have a piece of noon in a lantern.');
}

function fire(s: HouseState): Result {
  if (!shows(s, 'powder')) return no(s, 'You hold the flame to the little hole. There is nothing in there to burn.');
  if (shows(s, 'fired')) return no(s, 'It has been fired already.');
  const next = { ...mark(s, 'fired'), bag: s.bag.filter((t) => t !== 'horn'), at: { ...s.at, horn: 'gone' as Place } };
  return ok(next, 'You touch the flame to the little hole and turn your face away. BANG! Somewhere in the house something with claws goes up a wall.', 'bang');
}

function use(s: HouseState, spot: Spot, item?: Thing): Result {
  const inRoom = ROOM_OF[spot];
  if (inRoom !== s.room) return { state: s, say: null };
  if (tooDark(s)) return no(s, 'You feel about in the dark, and stop before you break something. You need a light.');
  switch (spot) {
    // ---- The hall ----
    case 'dial':
      if (item === 'arrow') return ok(place(s, 'arrow', 'clock', MIDNIGHT), 'The square hole slips over the square pin as if it had never been away. The arrow swings round by itself to the setting sun, and the great clock begins to tick.');
      if (item === 'lens') return no(s, 'Through the lens: sunrise on the left, the sun at the top, sunset on the right. The hollow at the bottom has been polished by something round.');
      if (item) return other(s, item, 'the dial');
      return no(s, clockGoes(s) ? 'The hand points where it was last sent. The pictures round the edge are worn, as if often touched.' : 'A great dial with no numbers: a sunrise, a sun, a sunset. In the middle is a bare square pin. Whatever turned there is gone.');
    case 'moon-hollow':
    case 'sun-picture': {
      const to: Place = spot === 'sun-picture' ? 'sun' : 'night';
      // The disc itself comes away in her hand, whatever else she is holding.
      if (where(s, 'moon') === to) return liftMoon(s);
      if (item === 'moon') {
        const say = to === 'sun' ? 'The silver disc fits over the sun, edge to edge, as if it had been cut to. A thin bright ring shows all round it.' : 'The silver face drops into the hollow with a click. The sleeping moon is back at the bottom of the day.';
        const next = place(s, 'moon', to, MIDNIGHT);
        if (eclipse(next) && where(s, 'bride') !== 'rail') return ok(next, `${say} And the house goes dark, at noon. Both little doors open. The small man rolls out, holds out his hand to an empty rail, and waits.`, 'hour');
        return ok(next, say, eclipse(next) ? 'hour' : undefined);
      }
      if (item) return other(s, item, to === 'sun' ? 'the painted sun' : 'the hollow');
      return no(s, to === 'night' ? 'A round, empty hollow, as wide as your hand. There is a scatter of small painted stars about it.' : 'A fat golden sun, with a face. It looks pleased with itself.');
    }
    case 'notch': {
      const place_ = where(s, 'moon');
      if (place_ !== 'night' && place_ !== 'sun') return { state: s, say: null };
      return liftMoon(s);
    }
    case 'rail-hers':
      if (!hersOut(s)) return no(s, item === 'bride' ? 'The little door is shut. This is not her hour.' : 'A little door on the right, painted with a sun. It is shut.');
      if (item === 'bride') return ok(place(s, 'bride', 'rail', MIDNIGHT), 'Her foot finds the pin on the rail. The bolt on the right of the front door slides back with a thump. She turns her head and looks along the rail at the other little door, which is shut.');
      if (item) return other(s, item, 'the rail');
      return no(s, where(s, 'bride') === 'rail' ? 'She stands in the sunlight, one hand out, looking at the other door.' : 'The little door with the sun on it stands open. Out of it runs a rail, with a pin for somebody to stand on. The somebody is missing.');
    case 'rail-his':
      if (item === 'bride' && hisOut(s)) return no(s, 'There is only room for one on his side. He looks at her as if he had forgotten how to breathe.');
      if (item) return other(s, item, 'the little door');
      return no(s, hisOut(s) ? (eclipse(s) ? 'He has come out in the middle of the day. He holds out his hand, and waits.' : 'A small man in a blue coat, under the moon. He holds out one hand to nobody. Behind him, the bolt on the left of the front door is drawn.') : 'A little door on the left, painted with a moon. It is shut.');
    case 'door':
      if (item) return no(s, 'The front door has no keyhole, and nothing to pry at. It is worked from the clock.');
      return no(s, `The front door. No handle, no keyhole: two iron bolts, and from each a rod runs up the wall into the clock, one to the little door with the moon and one to the little door with the sun. ${hisOut(s) ? 'The left bolt is drawn.' : hersOut(s) && where(s, 'bride') === 'rail' ? 'The right bolt is drawn.' : 'Both are shut.'}`);
    case 'weight':
    case 'ring':
      return cord(s, spot, item);
    case 'portrait':
      return portrait(s, item);
    case 'stick':
      return stick(s, item);
    case 'lantern':
      if (where(s, 'lantern') !== 'start') return empty(s, 'An empty hook.');
      if (item) return other(s, item, 'the lantern');
      return ok(take(s, 'lantern'), 'You unhook the lantern. There is oil in it. The matchbox beside it is empty.');
    case 'hall-window':
      return no(s, eclipse(s) ? 'Over the trees hangs a black sun with a burning ring. The birds have gone quiet.' : ['The moon, and the garden wall, and nobody in the lane.', 'Mist on the grass. The sun is only just up.', 'The sun is right overhead. The trees stand on their own shadows.', 'The sun is sitting on the hill.'][s.hour] ?? null);
    case 'cat':
      return cat(s, item);

    // ---- The workshop ----
    case 'cabinet':
      if (item) return other(s, item, 'the cabinet');
      return openCabinet(s) ?? no(s, shows(s, 'upper') ? 'Four enamel flowers round a brass middle. The bottom one seems to turn like the rest.' : 'A small cabinet with a glass door, shut fast. Round a brass middle, four enamel flowers: one at the left, one at the top, one at the right, one at the bottom. They turn.');
    case 'lens':
      if (!shows(s, 'upper') || where(s, 'lens') !== 'start') return { state: s, say: null };
      return ok(take(s, 'lens'), 'A thick round lens in a brass ring, the kind a clockmaker screws into his eye. It is warm where the light comes through it.');
    case 'turps':
      if (!shows(s, 'lower') || where(s, 'turps') !== 'start') return { state: s, say: null };
      return ok(take(s, 'turps'), 'A bottle with a paint-stained rag stuffed in its neck. It makes your eyes water.');
    case 'horn':
      if (where(s, 'horn') !== 'start') return empty(s, 'An empty nail.');
      if (item) return other(s, item, 'the horn');
      return ok(take(s, 'horn'), 'A little horn with a wooden stopper. Something inside it runs like sand. You put a few grains on your palm: black, and they smell of New Year’s Eve.');
    case 'cushion':
      return cushion(s, item);
    case 'bench':
      return no(s, item ? `You put the ${THING_NAMES[item]} on the bench, look at it, and pick it up again.` : 'His bench. Tiny tools, all in order. A penciled line on the wood: “What is done in the morning is done by evening. Never the other way.”');
    case 'clocks':
      return no(s, clockGoes(s) ? 'Every clock on the wall shows the same hour as the great one in the hall. None of them was wound.' : 'A wall of clocks, all stopped at the same moment.');

    // ---- The winter garden ----
    case 'finger':
      if (shows(s, 'shot')) return no(s, 'The stone finger is down. It moves like a little lever.');
      if (item) return other(s, item, 'the stone finger');
      return ok(place(mark(s, 'shot', MIDNIGHT), 'arrow', 'portrait', MIDNIGHT), 'The stone finger clicks down. The string sings, the arrow goes past your ear and out through the open door, and something in the hall goes THOCK.', 'shot');
    case 'arrow':
      if (where(s, 'arrow') !== 'start') return empty(s, 'His hands are empty.');
      return no(s, 'A brass arrow with a feathered tail, and a small square hole right through the middle of it. The string is drawn back hard against it: you cannot pull it free. One stone finger holds the string.');
    case 'string':
      if (!shows(s, 'shot')) return no(s, 'Stretched tight as a wire. You cannot get a finger behind it.');
      if (where(s, 'string') !== 'start') return empty(s, 'A bow with no string.');
      if (item) return other(s, item, 'the bowstring');
      return ok(take(s, 'string'), 'Now that it is slack, the string unhooks from the bow. It is long, and strong enough to hang a piano from.');
    case 'cupid':
      return no(s, item ? 'He is made of stone, and not interested.' : shows(s, 'shot') ? 'A stone boy with a bow. He looks rather proud of himself.' : 'A stone boy with a drawn bow, aiming through the open door into the hall.');
    case 'bed':
      if (item) return other(s, item, 'the flowers');
      return no(s, eclipse(s) ? 'The red one has closed and the white one has opened, as if the day had been folded in half.' : BED_SAYS[s.hour]);
    case 'gun':
    case 'lens-arm':
    case 'touch-hole':
      return gun(s, spot, item);
    case 'glass-roof':
      return no(s, eclipse(s) ? 'Through the glass: a black sun with a burning ring, and stars all round it.' : s.hour === NOON ? 'The sun beats straight down through the glass. It is hot enough in here to grow lemons.' : s.hour === MIDNIGHT ? 'Moonlight on every pane.' : 'The sun is too low to come through the roof. It only slides along it.');

    case 'night-cat':
      return s.hour === MIDNIGHT ? no(s, 'The gray cat sits on the wall with its back to you, looking up at the moon as if it were a dish of milk.') : { state: s, say: null };

    // ---- The attic ----
    case 'mobile':
      return no(s, 'Bits of old clocks on threads: a bell, a bent spring with a cog in it, a long thin hand. Each one turns at a touch.');
    case 'shadow':
      return no(s, s.hour !== EVENING ? 'A wall of square wooden panels, dozens of them, all alike.' : shadowRight(s) ? 'The scraps have made a woman, as clear as a portrait, reaching out. Her fingertip rests on one panel.' : 'The low sun throws the hanging things onto the paneling, huge and black. They make no sense. Almost.');
    case 'wrong-panel':
      return empty(s, item ? `You tap the panel with the ${THING_NAMES[item]}. Solid.` : 'You knock. Solid. There must be forty of these.');
    case 'panel':
      if (shows(s, 'panel')) return empty(s, 'A narrow space behind the panel, empty now.');
      return ok(mark(s, 'panel'), 'This one sounds different. You press, and it swings in. Behind it, upright in the dust, stands a tall white candle.');
    case 'candle':
      if (!shows(s, 'panel') || where(s, 'candle') !== 'start') return { state: s, say: null };
      return ok(take(s, 'candle'), 'It is far too heavy for wax. Near the top, where it is thinnest, something pale shows through. It looks like the top of a very small head.');
    case 'round-window':
      return no(s, s.hour === EVENING ? 'The sun is level with the window, and shines straight across the room.' : 'A round window, facing west. The sun will not reach it until evening.');
    case 'dress':
      return no(s, 'A wedding dress under a sheet. There is a pressed white flower pinned to it, and a pressed red one, on one stem of ribbon.');
    case 'mold':
      return no(s, 'A tall plaster mold in two halves, a pot crusted with wax, and a note: “If she cannot be with him, let her at least be safe. One day will let her out. It takes all of one.”');
  }
}

const BED_SAYS: Record<Hour, string> = {
  0: 'In the moonlight one flower has opened: a great white one, wide as a plate. All the rest are shut.',
  1: 'One flower is open to the early light: a blue trumpet. All the rest are shut.',
  2: 'In the full sun one flower is open: a red poppy. All the rest are shut.',
  3: 'One flower has opened for the evening: a yellow primrose. All the rest are shut.',
};

const ROOM_OF: Record<Spot, RoomId> = {
  dial: 'hall', 'moon-hollow': 'hall', 'sun-picture': 'hall', notch: 'hall', 'rail-hers': 'hall', 'rail-his': 'hall', door: 'hall', weight: 'hall', ring: 'hall', portrait: 'hall', stick: 'hall', lantern: 'hall', 'hall-window': 'hall', cat: 'hall',
  cabinet: 'workshop', lens: 'workshop', turps: 'workshop', horn: 'workshop', cushion: 'workshop', bench: 'workshop', clocks: 'workshop',
  arrow: 'garden', finger: 'garden', string: 'garden', cupid: 'garden', bed: 'garden', gun: 'garden', 'lens-arm': 'garden', 'touch-hole': 'garden', 'glass-roof': 'garden', 'night-cat': 'garden',
  mobile: 'attic', shadow: 'attic', panel: 'attic', 'wrong-panel': 'attic', candle: 'attic', 'round-window': 'attic', dress: 'attic', mold: 'attic',
};

function liftMoon(s: HouseState): Result {
  const dark = eclipse(s);
  return ok(take(s, 'moon'), dark ? 'You lift the disc away, and daylight falls back into the house.' : 'The silver disc comes away in your hand.', dark ? 'hour' : undefined);
}

/** The clock's weight and the attic hatch, and the string that can join them. */
function cord(s: HouseState, spot: 'weight' | 'ring', item?: Thing): Result {
  const mine: Mark = spot === 'weight' ? 'tieWeight' : 'tieRing';
  const other_: Mark = spot === 'weight' ? 'tieRing' : 'tieWeight';
  const reach = spot === 'ring' || s.hour >= NOON;
  if (item && item !== 'string') return other(s, item, spot === 'weight' ? 'the weight' : 'the ring');
  if (!reach) return no(s, clockGoes(s) ? `The clock's iron weight. At this hour it hangs up by the ceiling, far out of reach.` : null);
  if (hatchOpen(s)) return no(s, 'The weight has gone down, and the hatch has come down with it. A ladder has unfolded from the attic.');
  const tied = shows(s, mine);
  const half = shows(s, other_);
  // Either end first: the string stays behind, with its loose end hanging.
  if (item === 'string' || (half && !tied)) {
    let next = item === 'string' ? place(s, 'string', 'cord') : s;
    next = mark(next, mine);
    if (!half) return ok(next, `You knot one end to the ${spot}. The other end hangs loose.`);
    if (s.hour === EVENING) return ok(next, 'You knot the loose end fast. The weight joins the hatch. But it is evening: the weight is as low as it goes, and has nowhere left to fall.');
    return ok(next, 'You knot the loose end fast. Now the weight hangs from the hatch. Nothing happens, of course. A clock weight sinks slower than you can see.');
  }
  if (tied) return ok(take(unmark(s, 'tieWeight', 'tieRing'), 'string'), 'You pick the knots undone and take the string back.');
  if (spot === 'weight') return no(s, s.hour === EVENING ? 'An iron weight as big as a bucket, on the great clock’s chain. It has sunk all the way to the floor. You can barely tilt it.' : 'The iron weight, on its way down. It sinks all day, too slowly to see.');
  return no(s, RING_TEXT);
}

function portrait(s: HouseState, item?: Thing): Result {
  if (where(s, 'arrow') === 'portrait') {
    if (item) return other(s, item, 'the painting');
    return ok(take(s, 'arrow'), 'You work the arrow loose. It has gone through the blue sky, and a flake of blue comes away with it. Underneath, the sky is black. There is a star in it.');
  }
  if (item === 'turps') {
    if (shows(s, 'clean')) return empty(s, 'There is no more blue to wipe away.');
    return ok(mark(s, 'clean'), 'You wipe, and the blue comes off on the rag. Under it is a black sky full of stars, and in the middle of it a dark sun with a ring of fire. Under that sky the two of them are holding hands.');
  }
  if (item === 'lens') return no(s, shows(s, 'clean') ? 'In the corner, tiny: “Noon.”' : 'Through the lens you can see the blue was brushed on thick, long after the rest, by someone in a hurry.');
  if (item) return other(s, item, 'the painting');
  if (shows(s, 'clean')) return no(s, 'The two of them on their wedding day. The sun is a black disc with a ring of fire round it. The white flower and the red one are open side by side, and the moon is nowhere else in the sky.');
  const ridge = s.hour === EVENING ? ' In this low light you can see a ridge under the blue: a perfect ring, where no ring was painted.' : '';
  return no(s, `A bride and groom in front of this house, under a flat blue sky.${shows(s, 'shot') ? ' Where the arrow hit there is a small black hole in the blue.' : ' The sky looks newer than the people.'}${ridge}`);
}

function stick(s: HouseState, item?: Thing): Result {
  const here = isAt(s, 'candle', 'stick');
  if (item === 'candle') return ok(place(unmark(s, 'burn'), 'candle', 'stick'), 'The candle settles into the iron ring with a clunk. It stands as tall as your arm.');
  if (item === 'bride') return no(s, 'You have only just got her out of there.');
  if (item === 'lens' && here) return no(s, 'No sunlight falls on this side of the hall.');
  if (!here) return item ? other(s, item, 'the candlestick') : no(s, 'A great iron candlestick, taller than you are. Its ring is empty, and much too wide for any ordinary candle.');
  if (item === 'lantern') {
    if (!s.lit) return no(s, 'The lantern is not lit.');
    if (shows(s, 'burn')) return no(s, 'The candle is burning already.');
    return ok(mark(s, 'burn'), 'You hold the lantern’s flame to the wick until it takes. The candle burns with a small, steady light. It is going to take a very long time.');
  }
  if (item) return other(s, item, 'the candle');
  const gone = burned(s);
  if (shows(s, 'burn') && gone === 3) {
    if (where(s, 'bride') === 'start') return ok(take(s, 'bride'), 'The last of the wax has run away, and there she stands: a little porcelain woman in a yellow dress, one hand held out. You lift her free.');
    return empty(s, 'A pool of wax, and a burnt-out wick.');
  }
  if (gone === 2) return no(s, 'The wax has burned down to her waist. A little porcelain woman, held fast by the skirts. You dare not pull. The candle needed longer, and there is no more day.');
  if (gone === 1) return no(s, 'The wax has burned away from a tiny porcelain face with its eyes shut. The rest of her is still inside.');
  // Nothing has melted yet at the hour it was lit: it can be had back whole.
  if (where(s, 'bride') !== 'start') return no(s, 'Leave it be. It has done its work, or it is going to.');
  const lit = shows(s, 'burn');
  return ok(take(unmark(s, 'burn'), 'candle'), lit ? 'You blow the candle out and lift it down. It has hardly begun.' : 'You lift the candle out again.');
}

function cat(s: HouseState, item?: Thing): Result {
  if (catAt(s) !== 'on-clock') return { state: s, say: null };
  return no(s, item ? 'The cat looks at it, and at you, and does not come down.' : 'The gray cat is on top of the great clock, twice its usual size. It is not coming down today.');
}

function cushion(s: HouseState, item?: Thing): Result {
  if (dishFree(s)) {
    if (item) return other(s, item, 'the dish');
    return ok(take(s, 'moon'), 'The cat has gone, and left its dish licked clean. It is silver. Without the milk in it, it has a face: round, smiling, eyes shut. There is a notch in its rim.');
  }
  const pos = catAt(s);
  const dish = where(s, 'moon') === 'start';
  if (pos === 'curled') {
    if (item === 'string') return no(s, 'You trail the string past its nose. One eye opens, considers, and shuts.');
    if (item === 'horn') return no(s, 'It sniffs, sneezes, and tucks its nose under its tail. Somewhere a pipe knocks, and for a second every hair on it stands on end.');
    if (item) return no(s, `The cat does not care about the ${THING_NAMES[item]}.`);
    return no(s, dish ? 'A gray cat, fast asleep, curled up in a round dish that is much too small for it. You can see a rim of silver. You try to slide it out. The cat gets heavier. Then a door creaks somewhere, and for a second every hair on it stands on end.' : 'A gray cat, asleep on a bare cushion. It looks put out, even asleep.');
  }
  if (pos === 'drinking') return no(s, item ? 'The cat growls without lifting its nose from the milk.' : dish ? 'A gray cat, drinking milk from a round dish. It growls at your hand without stopping.' : 'The gray cat sits in front of an empty place on its cushion, and looks at you.');
  return (dish ? no : empty)(s, dish ? (s.hour === MIDNIGHT ? 'The cushion is empty. The cat is out, and so is the dish.' : 'A dish of milk, full to the brim, and no cat. You would only spill it.') : 'A cushion covered in gray hairs.');
}

function gun(s: HouseState, spot: Spot, item?: Thing): Result {
  const here = isAt(s, 'lens', 'gun');
  if (item === 'lens') {
    const next = place(s, 'lens', 'gun');
    const late = s.hour === EVENING ? ' The sun is nearly down. Anything it could do here, it would have had to do at noon.' : s.hour === NOON ? '' : ' A faint spot of light lies on the stone, well short of the little cannon. It will creep along as the sun climbs.';
    return ok(next, `The lens drops into the ring on the brass arm and clicks round.${late}`);
  }
  if (item === 'horn') {
    if (shows(s, 'fired')) return no(s, 'Its work is done.');
    if (shows(s, 'powder')) return no(s, 'It is full to the brim already.');
    return ok(mark(s, 'powder'), `You tip black grains into the little cannon until it will take no more.${s.hour === EVENING ? ' It feels late in the day to be doing this.' : ''}`);
  }
  if (item === 'lantern') return s.lit ? fire(s) : here ? lightLantern(s, false) : no(s, 'The lantern is not lit.');
  if (item) return other(s, item, 'the sundial');
  if (here && (spot === 'lens-arm' || spot === 'gun')) return ok(take(s, 'lens'), 'You twist the lens out of its ring.');
  if (spot === 'lens-arm') return no(s, 'A brass arm, curved like the path of the sun, with an empty ring at the end. It stands exactly over the little cannon.');
  if (spot === 'touch-hole') return no(s, shows(s, 'fired') ? 'A toy cannon, still smoking a little.' : shows(s, 'powder') ? 'A toy cannon, full to the brim with black grains.' : 'A brass cannon no longer than your hand. There is a tiny hole in the top, black with soot.');
  return no(s, 'A sundial. On it stand a brass cannon no longer than your hand, and over the cannon a curved arm with an empty ring. Cut into the stone: “I speak once a day, and the whole house hears.”');
}

/** An item tried on something it has nothing to do with. */
function other(s: HouseState, item: Thing, on: string): Result {
  return empty(s, `You try the ${THING_NAMES[item]} on ${on}. Nothing comes of it.`);
}

// ---------------------------------------------------------------------------
// Hints. `nextStep` knows one sure way on from anywhere she can get to, so a
// hint is never stuck and never wrong; tests/house.test.ts wanders at random
// and then follows it out.

export interface Step {
  key: string;
  /** A nudge, a fuller hint, and exactly what to do. */
  say: [string, string, string];
  move: Move;
}

const HOUR_NAMES: Record<Hour, string> = { 0: 'midnight', 1: 'morning', 2: 'noon', 3: 'evening' };

export function nextStep(s: HouseState): Step | null {
  if (s.won) return null;
  /** The move, or the way to the room and hour it has to be made in. */
  const step = (key: string, room: RoomId, hours: Hour[], move: Move, say: [string, string, string]): Step => {
    let m = move;
    if (hours.length && !hours.includes(s.hour)) m = s.room === 'hall' ? { type: 'hour', to: hours[0] as Hour } : { type: 'go', to: 'hall' };
    else if (s.room !== room) m = s.room === 'hall' ? { type: 'go', to: room } : { type: 'go', to: 'hall' };
    return { key, say, move: m };
  };
  const use_ = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
  const from = (h: number): Hour[] => ([MORNING, NOON, EVENING] as Hour[]).filter((x) => x >= h);

  if (!shows(s, 'shot')) return step('arrow', 'garden', [], use_('finger'), ['The great clock has nothing to point with. Something else in the house does.', 'Look closely at what the stone boy in the winter garden is holding, and at what is holding it back.', 'Press the stone finger that holds the bowstring.']);
  if (where(s, 'arrow') === 'portrait') return step('arrow-2', 'hall', [], use_('portrait'), ['The boy was aiming at something.', 'The arrow went through the open door into the hall.', 'Take the arrow out of the wedding painting in the hall.']);
  if (where(s, 'arrow') === 'bag') return step('hand', 'hall', [], use_('dial', 'arrow'), ['There is a square hole through the middle of the arrow. Where have you seen something square?', 'The great clock has a bare square pin, and no hand.', 'Hold the arrow and click the middle of the great clock.']);

  const moonAt = where(s, 'moon');
  const brideReady = where(s, 'bride') === 'rail';
  if (moonAt === 'sun' && !brideReady) return step('too-soon', 'hall', [], use_('notch'), ['He came out, and nobody was there to meet him. Someone is missing from the clock.', 'You have the right idea, too soon. The moon is needed in its own place for now.', 'Click the moon to lift it off the sun, and put it back in the hollow at the bottom of the clock.']);

  if (where(s, 'lens') === 'start') {
    const i = [0, 1, 2].find((n) => s.dials[n] !== DIAL_ANSWER[n]);
    const say: [string, string, string] = ['The little cabinet in the workshop has a flower at the left, one at the top and one at the right. What else in this house is laid out like that?', 'The great clock: sunrise at the left, the sun at the top, sunset at the right. Set each hour and go and see what is open in the flower bed.', 'Left: the blue trumpet. Top: the red poppy. Right: the yellow primrose. Then take the lens.'];
    // Anything but midnight, when the workshop is dark.
    return step('cabinet', 'workshop', [NOON, MORNING, EVENING], i !== undefined ? { type: 'dial', i } : shows(s, 'upper') ? use_('lens') : use_('cabinet'), say);
  }

  if (moonAt === 'start') {
    if (s.since.fired === undefined) {
      const say: [string, string, string] = ['The cat is lying on something round and silver, and the great clock has a round hollow with nothing in it. The cat will not move for you. But it cannot bear a noise.', 'The sundial in the winter garden speaks once a day, when the sun is highest. It needs something to burn, and something to light it with. Both have to be there by noon: what you leave there in the evening comes too late.', 'At noon, hold the little horn from the workshop wall and click the little cannon. Then put the lens in the ring above it.'];
      const loaded = (s.since.powder ?? 9) <= NOON;
      if (!loaded && where(s, 'horn') === 'start') return step('gun', 'workshop', [NOON, MORNING, EVENING], use_('horn'), say);
      if (!loaded) return step('gun', 'garden', [NOON, MORNING], use_('touch-hole', 'horn'), say);
      if (where(s, 'lens') === 'gun' && (s.put.lens ?? 0) > NOON) return step('gun', 'garden', [EVENING], use_('lens-arm'), say);
      return step('gun', 'garden', [NOON], use_('lens-arm', 'lens'), say);
    }
    return step('dish', 'workshop', from(Math.max(NOON, s.since.fired)), use_('cushion'), ['That was loud. Who would have minded it most?', 'The cat has left its place in the workshop, and its dish.', 'At noon or in the evening, take the silver dish from the cushion in the workshop.']);
  }
  if (moonAt === 'bag' && !brideReady) return step('moon', 'hall', [], use_('moon-hollow', 'moon'), ['The dish has a sleeping face. What sleeps all day?', 'It is the moon. The great clock has a sunrise, a sun, a sunset, and an empty hollow.', 'Hold the silver dish and click the hollow at the bottom of the great clock.']);

  if (where(s, 'candle') === 'start') {
    const c = cordSince(s);
    const say: [string, string, string] = ['The attic hatch wants something that pulls all day and never gets tired. There is one thing in the hall that does nothing else.', 'The great clock’s iron weight sinks from noon to evening. Join it to the ring of the hatch while it still has some way to fall. The boy in the garden has no more use for his bowstring.', 'At noon, hold the bowstring and click the weight beside the clock, then click the ring that hangs from the hatch. Then turn the clock to evening.'];
    if (where(s, 'string') === 'start') return step('hatch', 'garden', [], use_('string'), say);
    if (c > NOON) {
      if (where(s, 'string') === 'bag') return step('hatch', 'hall', [NOON], use_('weight', 'string'), say);
      const late = (s.since.tieWeight ?? 0) > NOON || (s.since.tieRing ?? 0) > NOON;
      if (late) return step('hatch', 'hall', [EVENING], use_((s.since.tieWeight ?? 9) <= EVENING ? 'weight' : 'ring'), say);
      return step('hatch', 'hall', [NOON], use_(s.since.tieWeight === undefined ? 'weight' : 'ring'), say);
    }
    const attic: [string, string, string] = ['In the attic the low sun shines through the hanging scraps. Look at the wall, not at the scraps.', 'Turn each of the three hanging pieces until their shadows join into one person. See what she is touching.', 'Click each hanging piece until the shadow is a whole woman with one arm out. Then press the panel under her fingertip, and take what is behind it.'];
    const i = s.pieces.findIndex((p) => p !== 0);
    if (i >= 0 && !shows(s, 'panel', EVENING)) return step('attic', 'attic', [EVENING], { type: 'turn', i }, attic);
    return step('attic', 'attic', [EVENING], shows(s, 'panel') || s.hour !== EVENING ? use_('candle') : use_('panel'), attic);
  }

  if (where(s, 'bride') === 'start') {
    if (!s.lit) {
      const say: [string, string, string] = ['A candle is no use without a flame, and the matchbox in the hall is empty. Where in this house did you last see something catch fire?', 'The lens lit the cannon with nothing but the noon sun. It can light something you can carry.', 'Take the lantern from its hook in the hall. At noon, in the winter garden, hold the lens and click the lantern.'];
      if (where(s, 'lantern') === 'start') return step('flame', 'hall', [], use_('lantern'), say);
      if (where(s, 'lens') === 'gun') return (s.put.lens ?? 0) <= NOON ? step('flame', 'garden', [NOON], use_('gun', 'lantern'), say) : step('flame', 'garden', [EVENING], use_('lens-arm'), say);
      return step('flame', 'garden', [NOON], { type: 'join', a: 'lens', b: 'lantern' }, say);
    }
    const say: [string, string, string] = ['There is somebody in the candle. “One day will let her out. It takes all of one.” When does a day begin?', 'The candle has to start burning at the very first hour there is. You can carry the flame there with you. The iron candlestick in the hall is the right size.', 'Turn the clock to midnight. Put the candle in the candlestick in the hall, click it with the lit lantern, and turn the clock to evening. Then take her.'];
    if (where(s, 'candle') === 'bag') return step('candle', 'hall', [MIDNIGHT], use_('stick', 'candle'), say);
    const burn = s.since.burn;
    if (burn === MIDNIGHT) return step('candle', 'hall', [EVENING], use_('stick'), say);
    if (burn !== undefined) return step('candle', 'hall', [burn], use_('stick'), say);
    if ((s.put.candle ?? 0) === MIDNIGHT) return step('candle', 'hall', [MIDNIGHT], use_('stick', 'lantern'), say);
    return step('candle', 'hall', [s.put.candle as Hour], use_('stick'), say);
  }
  if (!brideReady) return step('rail', 'hall', [NOON], use_('rail-hers', 'bride'), ['She holds out one hand, as somebody else does, somewhere in this house.', 'On the great clock, the door with the sun on it opens at one hour of the day, and its rail is empty.', 'Turn the clock to noon, and put her on the rail that comes out of the right-hand little door.']);

  const meet: [string, string, string] = shows(s, 'clean', EVENING)
    ? ['She comes out by day and he by night, and the door needs both. They have stood together once. You have seen the picture.', 'On their wedding day the moon was in front of the sun. You have both of those, on the clock.', 'Lift the moon out of its hollow (click it, and again if the hand only turns to it), put it over the sun at the top of the clock, and turn the hand to it.']
    : ['She comes out by day and he by night, and the door needs both. They must have stood together once. Somebody has painted over part of that day.', 'There is a black, starry sky under the blue of the wedding painting. The cabinet’s fourth flower, the one that opens at midnight, gives you something to clean it with.', 'It was an eclipse. Lift the moon out of its hollow (click it, and again if the hand only turns to it), put it over the sun at the top of the clock, and turn the hand to it.'];
  if (moonAt === 'night') return step('meet', 'hall', [], use_('notch'), meet);
  if (moonAt === 'bag') return step('meet', 'hall', [], use_('sun-picture', 'moon'), meet);
  return step('meet', 'hall', [NOON], { type: 'hour', to: NOON }, meet);
}

export { HOUR_NAMES };
