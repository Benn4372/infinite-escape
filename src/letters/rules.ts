// The Dead Letter Office: its rules.
//
// A small-town post office in 1912, after closing time. For a year two people
// wrote to each other every week, and every letter ended up here, returned to
// sender, so each thought the other had stopped writing. Every puzzle is a real
// trace that writing leaves behind: a blotter keeps what was blotted on it, back
// to front; a typewriter ribbon keeps everything typed through it; a renamed
// street is still on old envelopes; lemon juice is invisible until it is warmed.
//
// docs/the-dead-letter-office.md tells the whole route (it gives everything away).

export const LETTERS_TITLE = 'The Dead Letter Office';
/** Change this when the room changes: one saved before then starts again. */
export const LETTERS_VERSION = 1;

export type RoomId = 'counter' | 'office' | 'dead';
export type Thing = 'matches' | 'ribbon' | 'blotter' | 'lemon-letter' | 'spare-key';
export type Flag = 'stove' | 'read-ribbon' | 'read-blotter' | 'read-lemon' | 'dead-door' | 'box-open' | 'unlocked';

export type Spot =
  // The counter
  | 'front-door' | 'boxes' | 'box7' | 'notice' | 'returned' | 'map' | 'lost' | 'scale' | 'bell'
  // The postmaster's office
  | 'desk' | 'blotter' | 'typewriter' | 'ribbon' | 'lamp' | 'mirror' | 'stove' | 'dead-door' | 'calendar'
  // The dead letter room
  | 'pigeonholes' | 'tom-letters' | 'nell-letters' | 'lemon-letter' | 'sack' | 'sign';

export type Move =
  | { type: 'use'; spot: Spot; item?: Thing }
  | { type: 'go'; to: RoomId }
  | { type: 'join'; a: Thing; b: Thing }
  /** A letter wheel on the dead letter room's lock. */
  | { type: 'wheel'; i: number }
  /** A letter dial on Box 7. */
  | { type: 'dial'; i: number };
export type Effect = 'no' | 'empty' | 'won' | 'change';

export interface LettersState {
  version: number;
  room: RoomId;
  wheels: number[];
  dials: number[];
  bag: Thing[];
  at: Partial<Record<Thing, 'start' | 'bag' | 'gone'>>;
  flags: Flag[];
  won: boolean;
}

export interface Result {
  state: LettersState;
  say: string | null;
  fx?: Effect;
}

/** The dead letter room's lock wants the street that is no more. */
export const WHEELS = ['QHEMBTCWAS', 'OLRAUINEPH', 'NAMYSKEDOT'];
export const STREET = 'ELM';
/** Box 7 opens to the renter's combination: their initials, hers first. */
export const DIALS = ['ABCDEFGHIJKLMNOP', 'KLMNOPQRSTUVWXYZ'];
export const INITIALS = 'NT';

export const THING_NAMES: Record<Thing, string> = {
  matches: 'box of matches',
  ribbon: 'typewriter ribbon',
  blotter: 'sheet of blotting paper',
  'lemon-letter': 'blank letter that smells of lemons',
  'spare-key': 'spare front door key',
};
export const thingName = (s: LettersState, t: Thing): string => (t === 'lemon-letter' && has(s, 'read-lemon') ? 'letter from Tom' : THING_NAMES[t]);

export function newLetters(): LettersState {
  return { version: LETTERS_VERSION, room: 'counter', wheels: [0, 0, 0], dials: [0, 0], bag: [], at: {}, flags: [], won: false };
}

export const has = (s: LettersState, f: Flag): boolean => s.flags.includes(f);
export const where = (s: LettersState, t: Thing): 'start' | 'bag' | 'gone' => s.at[t] ?? 'start';
export const wheelWord = (s: LettersState): string => s.wheels.map((n, i) => WHEELS[i]?.[n] ?? '').join('');
export const dialWord = (s: LettersState): string => s.dials.map((n, i) => DIALS[i]?.[n] ?? '').join('');

const WAYS: Record<RoomId, RoomId[]> = { counter: ['office'], office: ['counter', 'dead'], dead: ['office'] };
export const waysFrom = (r: RoomId): RoomId[] => WAYS[r];

const flag = (s: LettersState, ...fs: Flag[]): LettersState => ({ ...s, flags: [...s.flags, ...fs.filter((f) => !s.flags.includes(f))] });
const put = (s: LettersState, t: Thing, p: 'bag' | 'gone'): LettersState => {
  const rest = s.bag.filter((x) => x !== t);
  return { ...s, at: { ...s.at, [t]: p }, bag: p === 'bag' ? [...rest, t] : rest };
};
const no = (s: LettersState, say: string | null): Result => ({ state: s, say, fx: 'no' });
/** There is nothing here, or nothing comes of it: the picture gives a small shake. */
const empty = (s: LettersState, say: string): Result => ({ state: s, say, fx: 'empty' });
const ok = (state: LettersState, say: string | null, fx?: Effect): Result => ({ state, say, fx });

/** Plays one move. A move that cannot be made from here changes nothing. */
export function play(s: LettersState, m: Move): Result {
  if (s.won) return { state: s, say: null };
  switch (m.type) {
    case 'go':
      if (!WAYS[s.room].includes(m.to)) return { state: s, say: null };
      if (m.to === 'dead' && !has(s, 'dead-door')) return { state: s, say: null };
      return ok({ ...s, room: m.to }, null);
    case 'join':
      return join(s, m.a, m.b);
    case 'wheel': {
      if (s.room !== 'office' || has(s, 'dead-door')) return { state: s, say: null };
      const next = { ...s, wheels: s.wheels.map((n, i) => (i === m.i ? (n + 1) % (WHEELS[i]?.length ?? 1) : n)) };
      return wheelWord(next) === STREET ? ok(flag(next, 'dead-door'), 'E, L, M. The lock gives a heavy click, and the door to the dead letter room swings in.', 'change') : ok(next, null);
    }
    case 'dial': {
      if (s.room !== 'counter' || has(s, 'box-open')) return { state: s, say: null };
      const next = { ...s, dials: s.dials.map((n, i) => (i === m.i ? (n + 1) % (DIALS[i]?.length ?? 1) : n)) };
      if (dialWord(next) !== INITIALS) return ok(next, null);
      return ok(put(flag(next, 'box-open'), 'spare-key', 'bag'), 'N, T. The little brass door of Box 7 springs open. Inside lies the spare key to the front door, and a small envelope in her hand: “For Tom, if he ever comes.”', 'change');
    }
    case 'use':
      if (m.item && !s.bag.includes(m.item)) return { state: s, say: null };
      return use(s, m.spot, m.item);
  }
}

function join(s: LettersState, a: Thing, b: Thing): Result {
  if (!s.bag.includes(a) || !s.bag.includes(b) || a === b) return { state: s, say: null };
  const pair = [a, b].sort().join('+');
  const lines: Record<string, string> = {
    'lemon-letter+matches': 'You would set fire to it. It wants warming, gently, not burning.',
    'blotter+lemon-letter': 'You press the blotting paper on the letter. Nothing comes off: whatever is on there is long dry.',
    'blotter+ribbon': 'Two things that have both been written on backwards. You hold them side by side. That does not help either of them.',
  };
  return no(s, lines[pair] ?? null);
}

const ROOM_OF: Record<Spot, RoomId> = {
  'front-door': 'counter', boxes: 'counter', box7: 'counter', notice: 'counter', returned: 'counter', map: 'counter', lost: 'counter', scale: 'counter', bell: 'counter',
  desk: 'office', blotter: 'office', typewriter: 'office', ribbon: 'office', lamp: 'office', mirror: 'office', stove: 'office', 'dead-door': 'office', calendar: 'office',
  pigeonholes: 'dead', 'tom-letters': 'dead', 'nell-letters': 'dead', 'lemon-letter': 'dead', sack: 'dead', sign: 'dead',
};

const RIBBON = '“TO NIGHT STAFF. The spare front door key is now kept in P.O. Box 7. Its renter has never once come to collect, so it is as good as a safe. You will not need the combination. — H. Pike, Postmaster.”';
const BLOTTER = '“NOTE. Combination of the dead letter room changed. It is now the OLD name of the street the council renamed in the spring: we no longer deliver there, and everything addressed to it goes back. — H.P.”';
const LEMON = '“Nell. If your father will not let you have my letters, take them yourself. My box at the post office is yours now: Box 7. Its combination is our two initials, yours first. I will wait for you on Thursday, by the boat. Always, Tom.”';

function use(s: LettersState, spot: Spot, item?: Thing): Result {
  if (ROOM_OF[spot] !== s.room) return { state: s, say: null };
  switch (spot) {
    // ---- The counter ----
    case 'front-door':
      if (item === 'spare-key') return ok({ ...flag(put(s, 'spare-key', 'gone'), 'unlocked'), won: true }, 'The spare key turns. Outside it is morning, and you are holding a year of letters that ought to have been delivered.', 'won');
      if (item) return tried(s, item, 'the front door');
      return no(s, 'The front door, locked for the night. The postmaster took his key home. Somebody should have told you before you came in to post your letter.');
    case 'notice':
      return no(s, '“NIGHT STAFF. The spare front door key is kept in one of the P.O. boxes, for safety. The postmaster will tell you which.”');
    case 'boxes':
      if (item) return tried(s, item, 'the post office boxes');
      return no(s, 'Twelve little brass doors, each with its number and a glass window, each locked with two letter dials. The renter sets them. Most of the windows show an empty box. In number 7 there is something.');
    case 'box7':
      if (has(s, 'box-open')) return empty(s, 'Box 7 stands open, with her small envelope still inside: “For Tom, if he ever comes.”');
      if (item) return tried(s, item, 'Box 7');
      return no(s, 'Box 7. Through its little window you can see a small envelope, and the bow of a key. Two letter dials. The renter chose the combination.');
    case 'returned':
      return no(s, 'An envelope pinned to the board as a warning, stamped in purple: “NO SUCH STREET. RETURN TO SENDER.” It is addressed to Miss Nell Avery, 4 Elm Street.');
    case 'map':
      return no(s, 'A map of the town. In red ink at the bottom: “Changed by the council this spring: Elm Street is now MILL LANE. Quay Street is now HARBOUR ROAD. Church Row is now ST ANNE’S WALK.”');
    case 'lost':
      if (where(s, 'matches') !== 'start') return empty(s, 'Lost property: one glove, an umbrella, and a hat nobody wants.');
      if (item) return tried(s, item, 'the lost property box');
      return ok(put(s, 'matches', 'bag'), 'Lost property: one glove, an umbrella, a hat nobody wants, and a box of matches. Nobody will miss those.');
    case 'scale':
      return no(s, item ? `You weigh the ${thingName(s, item)}. It weighs about what you would expect.` : 'A brass letter scale. It is very accurate, and nobody has any use for it tonight.');
    case 'bell':
      return no(s, 'Ding. Nobody comes.');

    // ---- The office ----
    case 'desk':
      return no(s, 'The postmaster’s desk, very tidy: a typewriter, a lamp, and a big pad of pink blotting paper with ink all over it.');
    case 'calendar':
      return no(s, 'A calendar. Every Thursday has been crossed out, all year, in the same small hand.');
    case 'lamp':
      if (item === 'ribbon') return ok(flag(s, 'read-ribbon'), `You unwind the ribbon and draw it slowly across the lamp. Each letter the typewriter struck has knocked the ink off it, so the words are written in light, one after another, in the order they were typed: ${RIBBON}`, 'change');
      if (item === 'blotter') return no(s, 'Against the light it is a mess of crossed lines, all back to front. Looking through it will not turn it round.');
      if (item === 'lemon-letter') return no(s, 'Held up to the lamp the paper is quite empty. A bulb is not warm enough to bring anything out.');
      if (item) return tried(s, item, 'the lamp');
      return no(s, 'A green desk lamp. It is on.');
    case 'typewriter':
      if (item) return tried(s, item, 'the typewriter');
      return no(s, where(s, 'ribbon') === 'start' ? 'His typewriter. The ribbon is the cheap kind that is only used once: everything he has typed is still on it, in a long line, as empty letters in the black.' : 'His typewriter, without its ribbon.');
    case 'ribbon':
      if (where(s, 'ribbon') !== 'start') return { state: s, say: null };
      return ok(put(s, 'ribbon', 'bag'), 'You lift the two spools out of the typewriter. The ribbon between them is full of little gaps, the shape of letters.');
    case 'blotter':
      if (where(s, 'blotter') !== 'start') return empty(s, 'The leather pad, with nothing on it.');
      if (item) return tried(s, item, 'the blotter');
      return ok(put(s, 'blotter', 'bag'), 'You slide the top sheet out of the blotter. He dried his notes on it: there is writing all over it, every line of it back to front.');
    case 'mirror':
      if (item === 'blotter') return ok(flag(s, 'read-blotter'), `In the mirror the writing on the blotter turns the right way round. Most of it is a muddle, but the last note he blotted lies on top of the rest: ${BLOTTER}`, 'change');
      if (item === 'ribbon') return no(s, 'The letters in the ribbon are the right way round already. It is the light through them that you need.');
      if (item) return tried(s, item, 'the mirror');
      return no(s, 'A mirror, for straightening one’s collar before facing the public.');
    case 'stove':
      if (item === 'matches') {
        if (has(s, 'stove')) return no(s, 'It is burning already.');
        return ok(flag(put(s, 'matches', 'gone'), 'stove'), 'You light the paper and kindling in the little stove. It catches, and in a minute the iron is warm.', 'change');
      }
      if (item === 'lemon-letter') {
        if (!has(s, 'stove')) return no(s, 'You hold it against the cold iron. Nothing.');
        return ok(flag(s, 'read-lemon'), `You hold the page near the warm stove, and brown writing comes up out of nowhere, as if somebody were writing it now. Lemon juice. He knew the postmaster read his letters. ${LEMON}`, 'change');
      }
      if (item) return tried(s, item, 'the stove');
      return no(s, has(s, 'stove') ? 'The little stove is burning nicely.' : 'A small iron stove, laid with paper and kindling. Cold.');
    case 'dead-door':
      if (has(s, 'dead-door')) return { state: s, say: null };
      if (item) return tried(s, item, 'the door');
      return no(s, '“DEAD LETTERS. STAFF ONLY.” A door with a lock of three letter wheels.');

    // ---- The dead letter room ----
    case 'sign':
      return no(s, '“DEAD LETTERS: post that cannot be delivered, and cannot be returned.” Underneath, smaller: “Or that the postmaster says cannot.”');
    case 'pigeonholes':
      return no(s, 'Pigeonholes to the ceiling, full of letters that never got anywhere. Two bundles have been tied up together on the table.');
    case 'sack':
      return no(s, 'A mail sack for the morning post, almost empty.');
    case 'nell-letters':
      if (item) return tried(s, item, 'her letters');
      return no(s, 'Letters from Nell to Tom, every week for a year, each stamped “Box unclaimed. Return to sender.” The last one says: “I will not write again, since you never answer. I hope you are happy.”');
    case 'tom-letters':
      if (item) return tried(s, item, 'his letters');
      return no(s, 'Letters from Tom to Nell, every week for a year, all to 4 Elm Street, every one of them stamped “No such street.” The last one asks why she never answers.');
    case 'lemon-letter':
      if (where(s, 'lemon-letter') !== 'start') return { state: s, say: null };
      return ok(put(s, 'lemon-letter', 'bag'), 'At the bottom of his bundle is one more envelope, from Tom. The page inside is blank. It smells, faintly, of lemons.');
  }
}

/** An item tried on something it has nothing to do with. */
function tried(s: LettersState, item: Thing, on: string): Result {
  return empty(s, `You try the ${thingName(s, item)} on ${on}. Nothing comes of it.`);
}

// ---------------------------------------------------------------------------
// Hints. `nextStep` knows one sure way on from anywhere she can get to;
// tests/letters.test.ts wanders at random and then follows it out.

export interface Step {
  key: string;
  /** A nudge, a fuller hint, and exactly what to do. */
  say: [string, string, string];
  move: Move;
}

export function nextStep(s: LettersState): Step | null {
  if (s.won) return null;
  const use_ = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
  const step = (key: string, room: RoomId, move: Move, say: [string, string, string]): Step => ({ key, say, move: s.room === room ? move : { type: 'go', to: WAYS[s.room].includes(room) ? room : 'office' } });

  if (!has(s, 'read-ribbon')) {
    const say: [string, string, string] = ['The notice says the postmaster will tell you which box the spare key is in. He is not here, but he typed his orders.', 'His typewriter ribbon is the kind used only once. Every letter he typed has left a gap in it. You would need light behind it to read them.', 'Take the ribbon from the typewriter and use it on the desk lamp. The key is in Box 7.'];
    return step('ribbon', 'office', where(s, 'ribbon') === 'start' ? use_('ribbon') : use_('lamp', 'ribbon'), say);
  }
  if (!has(s, 'dead-door')) {
    const say: [string, string, string] = ['Box 7 belongs to somebody who never came. His side of things may be in the dead letter room, but the postmaster changed its lock. He wrote himself a note about it, and blotted it.', 'Blotting paper keeps the ink back to front. A mirror puts it right. And the street he means is on the map, and on the returned envelope by the boxes.', 'Take the blotting paper to the mirror. The street that was renamed, and that letters are returned from, is Elm Street: set the wheels to E, L, M.'];
    if (!has(s, 'read-blotter')) return step('blotter', 'office', where(s, 'blotter') === 'start' ? use_('blotter') : use_('mirror', 'blotter'), say);
    const i = s.wheels.findIndex((n, k) => WHEELS[k]?.[n] !== STREET[k]);
    return step('blotter', 'office', { type: 'wheel', i }, say);
  }
  if (!has(s, 'read-lemon')) {
    const say: [string, string, string] = ['Tom’s last letter is blank, and smells of lemons. He knew somebody was reading his letters.', 'Lemon juice is invisible until it is warmed. A lamp is not warm enough. There is a stove in the office, and something to light it with in the lost property.', 'Take the matches from the lost property box and light the stove. Hold the blank letter to the warm stove.'];
    if (where(s, 'lemon-letter') === 'start') return step('lemon', 'dead', use_('lemon-letter'), say);
    if (!has(s, 'stove')) return where(s, 'matches') === 'start' ? step('lemon', 'counter', use_('lost'), say) : step('lemon', 'office', use_('stove', 'matches'), say);
    return step('lemon', 'office', use_('stove', 'lemon-letter'), say);
  }
  if (!has(s, 'box-open')) {
    const say: [string, string, string] = ['Tom gave his box to Nell, and its combination is something only the two of them share.', '“Our two initials, yours first.” He is writing to Nell.', 'Set the dials on Box 7 to N and T.'];
    const i = s.dials.findIndex((n, k) => DIALS[k]?.[n] !== INITIALS[k]);
    return step('box', 'counter', { type: 'dial', i }, say);
  }
  return step('door', 'counter', use_('front-door', 'spare-key'), ['You have the spare key.', 'It opens the front door.', 'Use the spare key on the front door.']);
}
