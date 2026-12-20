import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { emptyState, reduce } from '../src/core/state';
import { decodeSave, encodeSave } from '../src/save/saveService';
import { LOOKS, placesIn } from '../src/house/scenes';
import { burned, catAt, DIAL_ANSWER, dishFree, eclipse, EVENING, hatchOpen, hersOut, hisOut, MIDNIGHT, MORNING, newHouse, nextStep, NOON, play, shows, where, type HouseState, type Hour, type Move, type RoomId, type Spot, type Thing } from '../src/house/rules';

const use = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
const hour = (to: Hour): Move => ({ type: 'hour', to });
const go = (to: RoomId): Move => ({ type: 'go', to });
/** Plays moves in a row; every one has to change something. */
function run(s: HouseState, ...moves: Move[]): HouseState {
  for (const m of moves) {
    const next = play(s, m).state;
    expect(next, JSON.stringify(m)).not.toEqual(s);
    s = next;
  }
  return s;
}
/** Follows the hints until `stop`, or out of the house. */
function follow(s: HouseState, stop: (s: HouseState) => boolean = (x) => x.won, limit = 160): { s: HouseState; steps: Move[] } {
  const steps: Move[] = [];
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (next === s || JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    steps.push(n.move);
    s = next;
    if (steps.length > limit) throw new Error(`still inside after ${limit}: ${n.key}`);
  }
  return { s, steps };
}
const setDials = (n: number): Move[] => Array.from({ length: n }, (_, i) => Array.from({ length: (DIAL_ANSWER[i]! - newHouse().dials[i]! + 7) % 7 }, (): Move => ({ type: 'dial', i }))).flat();

const started = () => run(newHouse(), go('garden'), use('finger'), go('hall'), use('portrait'), use('dial', 'arrow'));

describe("the clockmaker's house", () => {
  it('can be finished by the route in docs/clockmakers-house.md', () => {
    let s = started();
    s = run(s, go('garden'), use('string'), go('hall'), use('lantern'), go('workshop'), ...setDials(3), use('lens'), use('horn'));
    s = run(s, go('hall'), hour(NOON), go('garden'), use('touch-hole', 'horn'), use('lens-arm', 'lens'));
    expect(shows(s, 'fired')).toBe(true);
    s = run(s, use('gun', 'lantern'), go('hall'), use('weight', 'string'), use('ring'), go('workshop'), use('cushion'));
    s = run(s, go('hall'), use('moon-hollow', 'moon'), hour(EVENING), go('attic'), { type: 'turn', i: 0 }, { type: 'turn', i: 0 }, { type: 'turn', i: 0 }, { type: 'turn', i: 1 }, { type: 'turn', i: 1 }, { type: 'turn', i: 2 }, use('panel'), use('candle'));
    s = run(s, go('hall'), hour(MIDNIGHT), use('stick', 'candle'), use('stick', 'lantern'), hour(EVENING), use('stick'), hour(NOON), use('rail-hers', 'bride'), use('notch'));
    expect(s.won).toBe(false);
    s = run(s, use('sun-picture', 'moon'));
    expect(s.won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and never shuts her in', () => {
    const spots: Spot[] = ['dial', 'moon-hollow', 'sun-picture', 'notch', 'rail-hers', 'rail-his', 'door', 'weight', 'ring', 'portrait', 'stick', 'lantern', 'cat', 'cabinet', 'lens', 'turps', 'horn', 'cushion', 'bench', 'clocks', 'arrow', 'finger', 'string', 'cupid', 'bed', 'gun', 'lens-arm', 'touch-hole', 'mobile', 'shadow', 'panel', 'wrong-panel', 'candle', 'mold'];
    const longest: number[] = [];
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newHouse();
      const moves = Math.floor(rng() * 400);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        // Some of the time she does the sensible thing, so the wandering gets deep into the house.
        const m: Move =
          r < 0.12 ? (nextStep(s)?.move as Move)
          : r < 0.25 ? go(pick(['hall', 'workshop', 'garden', 'attic'] as const))
          : r < 0.4 ? hour(pick([0, 1, 2, 3] as const))
          : r < 0.45 ? { type: 'dial', i: pick([0, 1, 2, 3]) }
          : r < 0.5 ? { type: 'turn', i: pick([0, 1, 2]) }
          : r < 0.56 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) }
          : use(pick(spots), rng() < 0.65 && s.bag.length ? pick(s.bag) : undefined);
        s = play(s, m).state;
        // Nothing is ever in two places, or lost. (A plain check: `expect` a million times over takes a minute.)
        if (new Set(s.bag).size !== s.bag.length || s.bag.some((t) => where(s, t) !== 'bag')) throw new Error(`her bag is wrong after ${JSON.stringify(m)}: ${JSON.stringify(s)}`);
      }
      if (!s.won) longest.push(follow(s).steps.length);
    }
    expect(longest.length).toBeGreaterThan(500);
  }, 60_000);

  it('every hint has three parts, the last of them exact', () => {
    const keys = new Set<string>();
    let s = newHouse();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(20);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['arrow', 'arrow-2', 'hand', 'cabinet', 'gun', 'dish', 'moon', 'hatch', 'attic', 'flame', 'candle', 'rail', 'meet']);
    expect(nextStep(s)).toBeNull();
  });
});

describe('what is done at one hour shows only later', () => {
  it('the cannon has to be loaded by noon', () => {
    let s = run(started(), go('workshop'), ...setDials(3), use('lens'), use('horn'), go('hall'), go('garden'), use('touch-hole', 'horn'), use('lens-arm', 'lens'), go('hall'));
    // Set in the evening, it is not there at noon.
    s = run(s, hour(NOON));
    expect(shows(s, 'fired')).toBe(false);
    expect(catAt(s)).toBe('curled');
    // Set in the morning, it goes off by itself when she turns the clock to noon.
    s = run(s, hour(EVENING), go('garden'), use('lens-arm'), go('hall'), hour(MORNING), go('garden'), use('touch-hole', 'horn'), use('lens-arm', 'lens'), go('hall'));
    const bang = play(s, hour(NOON));
    expect(bang.fx).toBe('bang');
    expect(dishFree(bang.state)).toBe(true);
    expect(dishFree(run(bang.state, hour(MORNING)))).toBe(false);
  });

  it('the weight needs time to fall', () => {
    const s = run(started(), go('garden'), use('string'), go('hall'));
    const late = run(s, use('weight', 'string'), use('ring'));
    expect(hatchOpen(late)).toBe(false);
    expect(play(late, go('attic')).state.room).toBe('hall');
    const inTime = run(s, hour(NOON), use('ring', 'string'), use('weight'));
    expect(hatchOpen(inTime)).toBe(false);
    expect(run(inTime, hour(EVENING), go('attic')).room).toBe('attic');
    // Out of reach in the morning.
    expect(play(run(s, hour(MORNING)), use('weight', 'string')).state.bag).toContain('string');
  });

  it('only a candle lit at midnight burns right down, and one lit too late can be had back', () => {
    const ready = follow(newHouse(), (x) => x.lit && where(x, 'candle') === 'bag').s;
    const home = ready.room === 'hall' ? ready : run(ready, go('hall'));
    for (const h of [MORNING, NOON, MIDNIGHT] as Hour[]) {
      const at = home.hour === h ? home : run(home, hour(h));
      const lit = run(at, use('stick', 'candle'), use('stick', 'lantern'));
      const end = run(lit, hour(EVENING));
      expect(burned(end)).toBe(3 - h);
      const tried = play(end, use('stick')).state;
      expect(tried.bag.includes('bride')).toBe(h === MIDNIGHT);
      if (h !== MIDNIGHT) expect(run(tried, hour(h), use('stick')).bag).toContain('candle');
    }
  });
});

describe('an emptied spot', () => {
  it('shakes instead of pretending there is something there', () => {
    const s = started();
    expect(play(s, use('door')).fx).toBe('no');
    const took = run(s, use('lantern'));
    expect(play(took, use('lantern')).fx).toBe('empty');
  });
});

describe('the two figures', () => {
  it('are out together only when the moon covers the sun', () => {
    let s = follow(newHouse(), (x) => where(x, 'moon') === 'night').s;
    for (const h of [0, 1, 2, 3] as Hour[]) {
      const at = s.hour === h ? s : run(s, hour(h));
      expect(hersOut(at) && hisOut(at)).toBe(false);
    }
    s = s.hour === NOON ? s : run(s, hour(NOON));
    // Trying it early is allowed, and shows her who is missing.
    const early = play(run(s, use('notch')), use('sun-picture', 'moon'));
    expect(eclipse(early.state)).toBe(true);
    expect(hersOut(early.state) && hisOut(early.state)).toBe(true);
    expect(early.state.won).toBe(false);
    expect(early.say).toContain('empty rail');
  });

  it('the moon can be picked up at every hour, from either place, with anything in hand', () => {
    const s = follow(newHouse(), (x) => where(x, 'moon') === 'night' && x.bag.includes('lens') === false && x.bag.length > 0).s;
    const home = s.room === 'hall' ? s : run(s, go('hall'));
    for (const h of [0, 1, 2, 3] as Hour[]) {
      const at = home.hour === h ? home : run(home, hour(h));
      for (const held of [undefined, at.bag[0]]) {
        const up = run(at, use('moon-hollow', held));
        expect(up.bag).toContain('moon');
        expect(run(up, use('sun-picture', 'moon'), use('sun-picture', held)).bag).toContain('moon');
      }
      expect(run(at, use('notch')).bag).toContain('moon');
      // On screen: one click brings the hand to it, the next picks it up.
      const click = (x: HouseState) => placesIn(x).find((p) => p.spot === 'moon-hollow');
      if (h !== MIDNIGHT) expect(click(at)?.move).toEqual(hour(MIDNIGHT));
      else expect(click(at)?.move).toBeUndefined();
    }
  });

  it('the painting under the paint is there to be found, but not needed', () => {
    let s = follow(newHouse(), (x) => where(x, 'bride') === 'rail').s;
    expect(shows(s, 'clean', EVENING)).toBe(false);
    expect(nextStep(s)?.say[0]).toContain('painted over');
    s = run(s, go('workshop'), ...setDials(4).slice(setDials(3).length), use('turps'), go('hall'), use('portrait', 'turps'));
    expect(nextStep(s)?.say[0]).toContain('You have seen the picture');
  });
});

describe('in the game', () => {
  it('keeps the house and the endless rooms apart, and saves both', () => {
    let s = reduce(emptyState(), { type: 'new-run', runSeed: 5 });
    const room = s.room;
    s = reduce(s, { type: 'open-game', mode: 'house', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: go('garden') });
    s = reduce(s, { type: 'tick', ms: 5000 });
    s = reduce(s, { type: 'to-title' });
    s = reduce(s, { type: 'open-game', mode: 'infinite', runSeed: 99 });
    expect(s.room).toEqual(room);
    expect(s.roomElapsedMs).toBe(0);
    const back = reduce(decodeSave(encodeSave(s, 0)) ?? emptyState(), { type: 'open-game', mode: 'house', runSeed: 1 });
    expect(back.screen).toBe('room');
    expect(back.clock?.s.room).toBe('garden');
    expect(back.clock?.ms).toBe(5000);
    // A new endless run leaves the house alone.
    expect(reduce(back, { type: 'new-run', runSeed: 8 }).clock?.s.room).toBe('garden');
  });

  it('a house saved before the remake starts again, and the endless rooms survive', () => {
    const run_ = reduce(emptyState(), { type: 'new-run', runSeed: 5 });
    const { clock: _none, theatre: _neither, ...old } = run_;
    const playing = decodeSave(encodeSave({ ...old, mode: 'house', shelf: { infinite: run_ } } as unknown as typeof run_, 0));
    expect(playing?.screen).toBe('title');
    expect(playing?.clock).toBeNull();
    const s = reduce(playing ?? emptyState(), { type: 'open-game', mode: 'house', runSeed: 1 });
    expect(s.clock?.s).toEqual(newHouse());
    expect(reduce(s, { type: 'open-game', mode: 'infinite', runSeed: 1 }).room).toEqual(run_.room);
  });

  it('clicking a second thing that does not go with the first just takes that one in hand', () => {
    let s = reduce(emptyState(), { type: 'open-game', mode: 'house', runSeed: 1 });
    const bag = follow(newHouse(), (x) => x.bag.includes('horn') && x.bag.includes('lens')).s;
    s = { ...s, clock: { s: bag, ms: 0 }, ui: { ...s.ui, selectedItem: 'horn' } };
    expect(reduce(s, { type: 'scene', move: { type: 'join', a: 'horn', b: 'lens' } }).ui.selectedItem).toBe('lens');
  });

  it('every step of the hints has a spot to click, in the room or looking closer', () => {
    let s = newHouse();
    while (!s.won) {
      const m = nextStep(s)?.move as Move;
      const places = placesIn(s);
      for (const p of places) if (p.in) expect(LOOKS[p.in].room).toBe(s.room);
      const found = m.type === 'join' || places.some((p) => (m.type === 'use' ? p.spot === m.spot : JSON.stringify(p.move) === JSON.stringify(m)));
      expect(found, JSON.stringify(m)).toBe(true);
      s = play(s, m).state;
    }
  });
});
