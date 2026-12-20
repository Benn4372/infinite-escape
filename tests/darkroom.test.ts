import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { emptyState, reduce } from '../src/core/state';
import { LOOKS, placesIn } from '../src/darkroom/def';
import { decodeSave, encodeSave } from '../src/save/saveService';
import { DROPS, has, LETTERS, locksLeft, newDarkroom, nextStep, play, SHAPES, TRAIL, where, WORD, type DarkroomState, type Light, type Move, type RoomId, type Spot, type Thing } from '../src/darkroom/rules';

const use = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
const go = (to: RoomId): Move => ({ type: 'go', to });
const light = (to: Light): Move => ({ type: 'light', to });
const press = (...ns: number[]): Move[] => ns.map((i) => ({ type: 'press', i }));
/** Plays moves in a row; every one has to change something. */
function run(s: DarkroomState, ...moves: Move[]): DarkroomState {
  for (const m of moves) {
    const next = play(s, m).state;
    expect(next, JSON.stringify(m)).not.toEqual(s);
    s = next;
  }
  return s;
}
/** Follows the hints until `stop`, or out of the door. */
function follow(s: DarkroomState, stop: (s: DarkroomState) => boolean = (x) => x.won, limit = 200): DarkroomState {
  let steps = 0;
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    s = next;
    if (++steps > limit) throw new Error(`still inside after ${limit}: ${n.key} ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
  }
  return s;
}
const turns = (type: 'shape' | 'letter', now: number[], want: number[], size: (i: number) => number): Move[] => want.flatMap((w, i) => Array.from({ length: (w - (now[i] ?? 0) + size(i)) % size(i) }, (): Move => ({ type, i })));
const SPOTS: Spot[] = ['front-door', 'keyhole', 'portraits', 'empty-frame', 'ledger', 'price-list', 'till', 'window', 'pane', 'coffee', 'dark-door', 'backdrop', 'roll', 'chair', 'birdie', 'camera', 'lens', 'holder', 'timer', 'shutter', 'notice', 'board', 'wrong-board', 'trays', 'developer', 'soda', 'plates', 'paper', 'knife', 'enlarger', 'carrier', 'enlarger-lens', 'easel', 'prints', 'print-dog', 'print-freckles', 'print-breakfast', 'print-trail', 'print-writing', 'print-photo'];
const THINGS: Thing[] = ['coffee', 'dark-key', 'winder', 'knife', 'soda', 'holder', 'lens', 'neg-her', 'neg-him', 'paper', 'print', 'front-key'];

describe('the darkroom', () => {
  it('can be finished by the route in docs/the-darkroom.md', () => {
    let s = run(newDarkroom(), ...press(4, 7, 5), use('coffee'), go('studio'), use('dark-door', 'dark-key'), use('holder'), go('dark'), use('soda'), use('trays', 'coffee'), use('trays', 'soda'), use('knife'));
    s = run(s, light('red'), use('trays', 'holder'), use('plates', 'holder'), go('studio'), use('holder', 'holder'), use('birdie', 'winder'), use('timer'), light('out'), use('shutter'), use('holder'), go('dark'), light('red'), use('trays', 'holder'));
    expect(has(s, 'saw-trail')).toBe(true);
    s = run(s, use('plates', 'holder'), go('studio'), use('holder', 'holder'), use('roll'), use('roll'), use('timer'), light('white'), use('shutter'), use('holder'), use('lens'), go('dark'), light('red'), use('trays', 'holder'));
    s = run(s, go('studio'), use('board', 'knife'), go('shop'), use('keyhole', 'front-key'), use('pane', 'knife'), ...turns('shape', s.shapes, TRAIL.map((x) => SHAPES.indexOf(x)), () => SHAPES.length));
    s = run(s, go('studio'), go('dark'), use('enlarger', 'lens'), use('enlarger', 'neg-her'), use('enlarger', 'neg-him'), use('paper'), use('enlarger', 'paper'), use('trays', 'print'), go('studio'), go('shop'));
    expect(locksLeft(s)).toBe(1);
    s = run(s, ...turns('letter', s.letters, [...WORD].map((c, i) => LETTERS[i]!.indexOf(c)), (i) => LETTERS[i]!.length));
    expect(s.won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and never shuts her in', () => {
    let wandered = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newDarkroom();
      const moves = Math.floor(rng() * 500);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        const m: Move =
          r < 0.16 ? (nextStep(s)?.move as Move)
          : r < 0.3 ? go(pick(['shop', 'studio', 'dark'] as const))
          : r < 0.4 ? light(pick(['white', 'red', 'out'] as const))
          : r < 0.44 ? { type: pick(['press', 'shape', 'letter'] as const), i: pick([0, 1, 2, 3]) }
          : r < 0.48 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) }
          : use(pick(SPOTS), rng() < 0.5 && s.bag.length ? pick(s.bag) : undefined);
        const res = play(s, m);
        // Nothing she does changes anything without words, but for what moves under her finger.
        if (m.type === 'use' && JSON.stringify(res.state) !== JSON.stringify(s) && !res.say) throw new Error(`silent: ${JSON.stringify(m)}`);
        s = res.state;
        if (new Set(s.bag).size !== s.bag.length || THINGS.some((t) => s.bag.includes(t) !== (where(s, t) === 'bag'))) throw new Error(`her bag is wrong after ${JSON.stringify(m)}: ${JSON.stringify(s)}`);
      }
      if (!s.won) {
        follow(s);
        wandered++;
      }
    }
    expect(wandered).toBeGreaterThan(500);
  }, 60_000);

  it('every hint has three parts, in a sensible order', () => {
    const keys = new Set<string>();
    let s = newDarkroom();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(20);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['till', 'dark-door', 'developer', 'her', 'shapes', 'key', 'word']);
    expect(nextStep(s)).toBeNull();
  });

  it('the three locks can be opened in any order', () => {
    const open = follow(newDarkroom(), (x) => has(x, 'saw-trail') && has(x, 'saw-writing') && has(x, 'photo') && where(x, 'front-key') === 'gone');
    const before = { ...open, room: 'shop' as const, light: 'white' as const, flags: open.flags.filter((f) => !f.startsWith('lock-')), bag: ['front-key' as Thing], at: { ...open.at, 'front-key': 'bag' as const }, shapes: [4, 0, 2, 7], letters: [0, 0, 1, 0, 1] };
    const ways: Move[][] = [[use('keyhole', 'front-key')], turns('shape', before.shapes, TRAIL.map((x) => SHAPES.indexOf(x)), () => SHAPES.length), turns('letter', before.letters, [...WORD].map((c, i) => LETTERS[i]!.indexOf(c)), (i) => LETTERS[i]!.length)];
    for (const order of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      let s: DarkroomState = before;
      for (const [n, k] of order.entries()) {
        s = run(s, ...ways[k]!);
        expect(s.won).toBe(n === 2);
      }
    }
  });
});

describe('the light', () => {
  it('red light hides red paint', () => {
    const s = newDarkroom();
    expect(play(s, use('price-list')).say).not.toContain('4.75');
    expect(play(run(s, light('red')), use('price-list')).say).toContain('By moonlight, $4.75');
  });

  it('glass and paper only come out in red light, and nothing is ever ruined', () => {
    const s = follow(newDarkroom(), (x) => x.room === 'dark' && x.plate === 'empty' && where(x, 'holder') === 'bag');
    for (const wrong of ['white', 'out'] as Light[]) {
      const at = { ...s, light: wrong };
      expect(play(at, use('plates', 'holder')).state).toBe(at);
      expect(play(at, use('paper')).state).toBe(at);
    }
    expect(run({ ...s, light: 'red' }, use('plates', 'holder')).plate).toBe('fresh');
  });
});

describe('the camera sees what was really there', () => {
  const ready = (set: Partial<DarkroomState>): DarkroomState => ({ ...newDarkroom(), room: 'studio', plate: 'fresh', flags: ['winder-in'], ...set });
  const picture = (set: Partial<DarkroomState>) => play(ready(set), use('shutter')).state.plate;

  it('by the light, the time, the birdie and the backdrop', () => {
    expect(picture({ light: 'out', long: true, birdie: true })).toBe('trail');
    expect(picture({ light: 'out', long: false, birdie: true })).toBe('dot');
    expect(picture({ light: 'out', long: true, birdie: false })).toBe('black');
    // Old plates cannot see red.
    for (const drop of DROPS) expect(picture({ light: 'red', long: true, drop, birdie: true })).toBe('black');
    expect(DROPS.map((drop) => picture({ light: 'white', long: false, drop }))).toEqual(['garden', 'moon', 'writing']);
    expect(picture({ light: 'white', long: true, birdie: true })).toBe('white');
  });

  it('never puts a second picture on a used plate, and needs its lens', () => {
    const s = { ...newDarkroom(), room: 'studio' as const };
    expect(play(s, use('shutter')).state.plate).toBe('her');
    const bare = run(ready({}), use('lens'));
    expect(play(bare, use('shutter')).state).toBe(bare);
  });

  it('a picture that did not work costs nothing but the plate, and there are always more', () => {
    let s: DarkroomState = { ...ready({ light: 'out', long: false, birdie: true }), flags: ['winder-in', 'dark-door', 'tray-coffee', 'tray-soda'] };
    for (let i = 0; i < 4; i++) s = run(s, use('shutter'), use('holder'), go('dark'), light('red'), use('trays', 'holder'), use('plates', 'holder'), go('studio'), use('holder', 'holder'), light('out'));
    expect(s.plate).toBe('fresh');
  });
});

describe('the two of them', () => {
  it('say nothing apart, and something together', () => {
    const s = follow(newDarkroom(), (x) => where(x, 'paper') === 'bag');
    const one = run(s, use('carrier'));
    expect(play(one, use('enlarger', 'paper')).say).toContain('only half of something');
    expect(where(run(s, use('enlarger', 'paper')), 'print')).toBe('bag');
  });

  it('his picture is in plain sight from the start, but it takes the knife', () => {
    const s = newDarkroom();
    expect(play(s, use('pane')).say).toContain('his face is black');
    expect(play(s, use('pane')).state).toBe(s);
  });
});

describe('in the game', () => {
  it('is saved with the others, and a save from before it still opens', () => {
    let s = reduce(reduce(emptyState(), { type: 'open-game', mode: 'theatre', runSeed: 1 }), { type: 'open-game', mode: 'darkroom', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: light('red') });
    s = reduce(s, { type: 'tick', ms: 3000 });
    const back = decodeSave(encodeSave(s, 0)) ?? emptyState();
    expect([back.screen, back.darkroom?.s.light, back.darkroom?.ms, back.theatre?.ms]).toEqual(['room', 'red', 3000, 0]);
    const { darkroom: _none, ...old } = reduce(emptyState(), { type: 'open-game', mode: 'theatre', runSeed: 1 });
    const opened = decodeSave(encodeSave(old as ReturnType<typeof emptyState>, 0));
    expect([opened?.screen, opened?.darkroom]).toEqual(['room', null]);
  });

  it('every step of the hints has a spot to click, in the room or looking closer', () => {
    let s = newDarkroom();
    while (!s.won) {
      const m = nextStep(s)?.move as Move;
      const places = placesIn(s);
      for (const p of places) if (p.in) expect(LOOKS[p.in as keyof typeof LOOKS]?.room).toBe(s.room);
      const found = places.some((p) => (m.type === 'use' ? p.spot === m.spot : p.move?.type === m.type && (p.move.to ?? p.move.i) === ('to' in m ? m.to : 'i' in m ? m.i : undefined)));
      expect(found, JSON.stringify(m)).toBe(true);
      s = play(s, m).state;
    }
  });
});
