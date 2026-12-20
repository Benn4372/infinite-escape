import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { emptyState, reduce } from '../src/core/state';
import { LOOKS, placesIn } from '../src/nextdoor/scenes';
import { decodeSave, encodeSave } from '../src/save/saveService';
import { asleep, canvasPicture, has, heldRound, hot, newNextDoor, nextStep, play, sheetPicture, sideOf, SIDE_OF, where, type Move, type NextDoorState, type Spot, type Thing } from '../src/nextdoor/rules';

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
function follow(s: NextDoorState, stop: (s: NextDoorState) => boolean = (x) => x.won, limit = 150): { s: NextDoorState; steps: number } {
  let steps = 0;
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    s = next;
    if (++steps > limit) throw new Error(`still shut after ${limit}: ${n.key} ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
  }
  return { s, steps };
}
const SPOTS = Object.keys(SIDE_OF) as Spot[];
const THINGS: Thing[] = ['hammer', 'nail', 'sheet', 'canvas', 'wool', 'lily-knob', 'star-knob'];

describe('next door', () => {
  it('can be finished by the route in docs/next-door.md', () => {
    let s = run(newNextDoor(), use('toolbox'), use('hole-his', 'nail'), use('hole-his', 'hammer'), use('hole-hers'), use('fuse-his'), use('in-sheet'));
    s = run(s, use('valve-hers'), use('lullaby'), use('cat-his', 'lily-knob'), use('lullaby'), use('valve-hers'), use('valve-his'), use('cat-hers'));
    s = run(s, use('march'), use('piano'), use('fallen-hers'), use('gap-hers'), use('gap-hers', 'star-knob'), use('fallen-his'));
    s = run(s, use('canvas'), use('hook', 'canvas'), use('fuse-hers'), use('in-canvas'), use('vent-his'), use('fan'), use('sheet'), use('radiator-hers', 'sheet'), use('strip-hers'), use('strip-his'));
    s = run(s, use('strip-hers', 'lily-knob'), use('strip-his', 'star-knob'), use('valve-his'), use('gap-hers', 'wool'), use('fallen-his'), use('strip-his', 'wool'), use('table'), use('fuse-his'));
    expect(heldRound(s)).toBe(true);
    expect(run(s, use('strip-hers')).won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and never shuts them in', () => {
    let wandered = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newNextDoor();
      const moves = Math.floor(rng() * 300);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        const m: Move = r < 0.16 ? (nextStep(s)?.move as Move) : r < 0.2 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) } : use(pick(SPOTS), rng() < 0.5 && s.bag.length ? pick(s.bag) : undefined);
        s = play(s, m).state;
        if (new Set(s.bag).size !== s.bag.length || THINGS.some((t) => s.bag.includes(t) !== !!sideOf(s, t))) throw new Error(`a bag is wrong after ${JSON.stringify(m)}: ${JSON.stringify(s)}`);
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
    let s = newNextDoor();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(20);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['nail', 'sheet', 'cat', 'march', 'steam', 'knobs', 'wool', 'roll', 'both']);
    expect(nextStep(s)).toBeNull();
  });
});

describe('one wall, two sides', () => {
  it('only one side has light, and the hole throws it onto the other', () => {
    const s = follow(newNextDoor(), (x) => has(x, 'hole')).s;
    const his = s.power === 'his' ? s : run(s, use('fuse-hers'));
    expect(sheetPicture(his)).toBe(true);
    const hung = run(his, use('canvas'), use('hook', 'canvas'));
    expect(canvasPicture(hung)).toBe(false);
    const hers = run(hung, use('fuse-his'));
    expect([sheetPicture(hers), canvasPicture(hers)]).toEqual([false, true]);
    // Each can only take what is behind them once it can be seen.
    expect(play(hers, use('in-sheet')).state).toBe(hers);
    expect(run(hers, use('in-canvas')).bag).toContain('wool');
  });

  it('one pipe heats one side at a time, and the cat follows it unless it is asleep', () => {
    const s = newNextDoor();
    expect([hot(s, 'hers'), hot(s, 'his'), s.cat]).toEqual([false, false, 'hall']);
    const his = run(s, use('valve-hers'));
    expect([hot(his, 'his'), his.cat]).toEqual([true, 'his']);
    const night = run(his, use('fuse-hers'), use('lullaby'));
    expect(asleep(night)).toBe(true);
    const moved = run(night, use('valve-hers'), use('valve-his'));
    expect([hot(moved, 'hers'), moved.cat]).toEqual([true, 'his']);
    // The record stops with the light, and the cat wakes.
    expect(run(moved, use('fuse-hers')).cat).toBe('hers');
  });

  it('round things roll from her to him, never back, and wool only past a cat that is not looking', () => {
    const s = { ...follow(newNextDoor(), (x) => where(x, 'wool') === 'hers').s };
    const open = has(s, 'snake') ? s : run(s, use('gap-hers'));
    const awake = { ...open, music: 'off' as const, cat: 'hers' as const, valves: { hers: true, his: false } };
    expect(where(play(awake, use('gap-hers', 'wool')).state, 'wool')).toBe('start');
    const out = { ...open, music: 'off' as const, cat: 'hall' as const, valves: { hers: true, his: true } };
    const rolled = run(out, use('gap-hers', 'wool'), use('fallen-his'));
    expect(play(rolled, use('gap-his', 'wool')).state).toBe(rolled);
  });

  it('in the dark everything still works except what is electric, and that changes nothing', () => {
    const start = newNextDoor();
    for (const m of [use('lullaby'), use('march')]) expect(play(start, m)).toMatchObject({ state: start, fx: 'empty' });
    expect(run(start, use('valve-his')).valves.his).toBe(false);
    expect(run(start, use('toolbox')).bag).toContain('nail');
    const dark = run(start, use('fuse-his'));
    expect(play(dark, use('fan'))).toMatchObject({ state: dark, fx: 'empty' });
    expect(has(run(dark, use('gap-hers')), 'snake')).toBe(true);
    // A record left on can still be taken off in the dark.
    expect(run(dark, use('lullaby'), use('fuse-his'), use('lullaby')).music).toBe('off');
  });

  it('neither of them can use what the other is carrying', () => {
    const s = run(newNextDoor(), use('toolbox'));
    expect(play(s, use('piano', 'hammer')).state).toBe(s);
    expect(play(s, use('piano', 'hammer')).say).toBeNull();
  });
});

describe('the door', () => {
  it('opens only when both knobs are turned at once', () => {
    const s = follow(newNextDoor(), (x) => has(x, 'wool-knob') && has(x, 'wool-table')).s;
    const quiet = { ...s, music: 'off' as const, power: 'his' as const };
    expect(play(quiet, use('strip-hers')).state.won).toBe(false);
    const turning = run(quiet, use('lullaby'));
    expect(play(turning, use('strip-hers')).state.won).toBe(true);
    // With the light on her side the record stands still.
    expect(play(run(turning, use('fuse-hers')), use('strip-hers')).state.won).toBe(false);
  });

  it('each knob is for the other one’s side', () => {
    const s = follow(newNextDoor(), (x) => has(x, 'peeled-hers') && has(x, 'peeled-his')).s;
    expect([sideOf(s, 'lily-knob'), sideOf(s, 'star-knob')]).toEqual(['hers', 'his']);
    const swapped: NextDoorState = { ...s, at: { ...s.at, 'lily-knob': 'his', 'star-knob': 'hers' } };
    expect(play(swapped, use('strip-hers', 'star-knob')).say).toContain('does not grip');
    expect(play(swapped, use('strip-his', 'lily-knob')).say).toContain('does not grip');
  });
});

describe('in the game', () => {
  it('is saved with the others, and an older save without it still opens', () => {
    let s = reduce(reduce(emptyState(), { type: 'open-game', mode: 'theatre', runSeed: 1 }), { type: 'open-game', mode: 'nextdoor', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: use('toolbox') });
    s = reduce(s, { type: 'tick', ms: 3000 });
    const back = decodeSave(encodeSave(s, 0)) ?? emptyState();
    expect(back.screen).toBe('room');
    expect([back.nextdoor?.s.bag, back.nextdoor?.ms]).toEqual([['hammer', 'nail'], 3000]);
    expect(back.theatre?.ms).toBe(0);
    const { nextdoor: _none, ...old } = reduce(emptyState(), { type: 'open-game', mode: 'theatre', runSeed: 1 });
    const opened = decodeSave(encodeSave(old as ReturnType<typeof emptyState>, 0));
    expect([opened?.screen, opened?.nextdoor]).toEqual(['room', null]);
  });

  it('every step of the hints has a spot to click, on the side of whoever has to do it', () => {
    let s = newNextDoor();
    while (!s.won) {
      const m = nextStep(s)?.move as Extract<Move, { type: 'use' }>;
      const place = placesIn(s).find((p) => p.spot === m.spot);
      expect(place, JSON.stringify(m)).toBeDefined();
      expect(place?.side).toBe(SIDE_OF[m.spot]);
      if (place?.in) expect(LOOKS[place.in]).toBeDefined();
      s = play(s, m).state;
    }
  });
});
