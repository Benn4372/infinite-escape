import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { emptyState, reduce } from '../src/core/state';
import { asleep, beam, has, heldRound, hot, newNextDoor, nextStep, play, sheetPicture, sideOf, SIDE_OF, where, type Move, type NextDoorState, type Spot, type Thing } from '../src/nextdoor/rules';
import { LOOKS, placesIn } from '../src/nextdoor/scenes';
import { decodeSave, encodeSave } from '../src/save/saveService';

const use = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
/** Plays moves in a row; every one has to change something. */
function run(s: NextDoorState, ...moves: Move[]): NextDoorState {
  for (const m of moves) {
    const next = play(s, m).state;
    expect(next, JSON.stringify(m)).not.toEqual(s);
    s = next;
  }
  return s;
}
/** Follows the hints until `stop`, or until the door is open. */
function follow(s: NextDoorState, stop: (s: NextDoorState) => boolean = (x) => x.won, limit = 120): NextDoorState {
  let steps = 0;
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    s = next;
    if (++steps > limit) throw new Error(`still shut after ${limit}: ${n.key} ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
  }
  return s;
}
const SPOTS = Object.keys(SIDE_OF) as Spot[];
const THINGS: Thing[] = ['hammer', 'nail', 'sheet', 'kettle', 'wool', 'ledge-knob', 'shelf-knob'];

describe('next door', () => {
  it('can be finished by the route in docs/next-door.md', () => {
    let s = run(newNextDoor(), use('toolbox'), use('cross', 'nail'), use('cross', 'hammer'), use('point'));
    s = run(s, use('laundry'), use('line', 'sheet'), use('in-sheet'), use('march'), use('fallen'));
    s = run(s, use('valve-hers'), use('valve-his'), use('cat-his', 'shelf-knob'), use('valve-hers'), use('valve-his'), use('cat-hers'));
    s = run(s, use('vent-his'), use('kettle'), use('bucket', 'kettle'), use('kettle', 'kettle'), use('fuse'), use('kettle'), use('door-hers'), use('door-his'));
    s = run(s, use('door-hers', 'shelf-knob'), use('door-his', 'ledge-knob'), use('valve-his'), use('knitting'), use('door-hers', 'wool'), use('fallen'), use('door-his', 'wool'), use('door-his', 'hammer'));
    expect(heldRound(s)).toBe(true);
    expect(run(s, use('door-hers')).won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and never shuts them in', () => {
    let wandered = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newNextDoor();
      const moves = Math.floor(rng() * 250);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        const m: Move = r < 0.1 ? (nextStep(s)?.move as Move) : r < 0.15 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) } : use(pick(SPOTS), rng() < 0.5 && s.bag.length ? pick(s.bag) : undefined);
        s = play(s, m).state;
        if (new Set(s.bag).size !== s.bag.length || THINGS.some((t) => s.bag.includes(t) !== !!sideOf(s, t))) throw new Error(`a bag is wrong after ${JSON.stringify(m)}: ${JSON.stringify(s)}`);
      }
      if (!s.won) {
        follow(s);
        wandered++;
      }
    }
    expect(wandered).toBeGreaterThan(400);
  }, 60_000);

  it('every hint has three parts, in a sensible order', () => {
    const keys = new Set<string>();
    let s = newNextDoor();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(20);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['nail', 'sheet', 'march', 'cat', 'steam', 'knobs', 'wool']);
    expect(nextStep(s)).toBeNull();
  });
});

describe('nothing happens unseen, or by accident', () => {
  it('whatever a click changes, it says so; and a bag never gains anything without words', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const source = new Rng(seed);
      const pick = <T,>(xs: readonly T[]): T => xs[source.nextU32() % xs.length] as T;
      let s = newNextDoor();
      for (let i = 0; i < 120 && !s.won; i++) {
        const m: Move = i % 6 ? use(pick(SPOTS), i % 2 && s.bag.length ? pick(s.bag) : undefined) : (nextStep(s)?.move as Move);
        const res = play(s, m);
        if (JSON.stringify(res.state) !== JSON.stringify(s) && !res.say) throw new Error(`silent: ${JSON.stringify(m)}`);
        s = res.state;
      }
    }
  });

  it('says what the goal is from the first click on the door', () => {
    for (const spot of ['door-hers', 'door-his'] as Spot[]) expect(play(newNextDoor(), use(spot)).say).toMatch(/There is a door.*Steam would shift it/);
  });

  it('the light shows itself before there is a sheet to catch it, and says what it wants', () => {
    const s = follow(newNextDoor(), (x) => has(x, 'hole'));
    expect([beam(s), sheetPicture(s)]).toEqual([true, false]);
    expect(play(s, use('smudge')).say).toContain('plain and white');
    // The ledge only gives up the knob once it can be seen.
    expect(play(s, use('ledge')).state).toBe(s);
    expect(run(s, use('laundry'), use('smudge', 'sheet'), use('ledge')).bag).toContain('ledge-knob');
  });

  it('in the dark everything works except what is electric, and that changes nothing', () => {
    const start = newNextDoor();
    const full = run(start, use('kettle'), use('bucket', 'kettle'), use('kettle', 'kettle'));
    expect(play(full, use('kettle'))).toMatchObject({ state: full, fx: 'empty' });
    const hers = run(start, use('fuse'));
    for (const m of [use('lullaby'), use('march')]) expect(play(hers, m)).toMatchObject({ state: hers, fx: 'empty' });
    expect(run(hers, use('toolbox')).bag).toContain('nail');
  });
});

describe('through the wall, under it and round it', () => {
  it('the cat goes where it is warm, with whatever is on its collar', () => {
    const s = newNextDoor();
    expect([hot(s, 'hers'), s.cat]).toEqual([true, 'hers']);
    const his = run(s, use('valve-hers'), use('valve-his'));
    expect([hot(his, 'his'), his.cat]).toEqual([true, 'his']);
    const tied = run({ ...his, bag: ['shelf-knob'], at: { 'shelf-knob': 'his' } }, use('cat-his', 'shelf-knob'), use('valve-his'), use('valve-hers'));
    expect(run(tied, use('cat-hers')).at['shelf-knob']).toBe('hers');
  });

  it('wool gets past the cat only if it is asleep or out', () => {
    const s = run(newNextDoor(), use('knitting'));
    expect(where(play(s, use('door-hers', 'wool')).state, 'wool')).toBe('start');
    const out = run(s, use('valve-his'));
    expect(out.cat).toBe('hall');
    expect(where(run(out, use('door-hers', 'wool')), 'wool')).toBe('floor-his');
    const night = run(s, use('lullaby'));
    expect(asleep(night)).toBe(true);
    expect(where(run(night, use('door-hers', 'wool')), 'wool')).toBe('floor-his');
  });

  it('the door opens only with both knobs turned', () => {
    const s = follow(newNextDoor(), (x) => where(x, 'wool') === 'knob');
    expect(play(s, use('door-hers')).state.won).toBe(false);
    expect(run(s, use('door-his', 'hammer'), use('door-hers')).won).toBe(true);
  });

  it('neither of them can use what the other is carrying', () => {
    const s = run(newNextDoor(), use('toolbox'));
    expect(play(s, use('bucket', 'hammer'))).toMatchObject({ state: s, say: null });
  });
});

describe('in the game', () => {
  it('is saved with the others, and one saved before it was reworked starts again', () => {
    let s = reduce(reduce(emptyState(), { type: 'open-game', mode: 'theatre', runSeed: 1 }), { type: 'open-game', mode: 'nextdoor', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: use('toolbox') });
    s = reduce(s, { type: 'tick', ms: 3000 });
    const back = decodeSave(encodeSave(s, 0)) ?? emptyState();
    expect(back.screen).toBe('room');
    expect([back.nextdoor?.s.bag, back.nextdoor?.ms]).toEqual([['hammer', 'nail'], 3000]);
    const old = decodeSave(encodeSave({ ...s, nextdoor: { s: { ...newNextDoor(), version: 1 }, ms: 9 } }, 0));
    expect([old?.screen, old?.nextdoor, old?.theatre?.ms]).toEqual(['title', null, 0]);
  });

  it('every step of the hints has a spot to click, on the side of whoever has to do it', () => {
    let s = newNextDoor();
    while (!s.won) {
      const m = nextStep(s)?.move as Extract<Move, { type: 'use' }>;
      const place = placesIn(s).find((p) => p.spot === m.spot);
      expect(place, JSON.stringify(m)).toBeDefined();
      expect(place?.side ?? null).toBe(SIDE_OF[m.spot]);
      if (place?.in) expect(LOOKS[place.in]).toBeDefined();
      s = play(s, m).state;
    }
  });
});
