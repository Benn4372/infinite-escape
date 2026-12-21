import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { DIALS, has, INITIALS, newLetters, nextStep, play, STREET, WHEELS, where, type LettersState, type Move, type RoomId, type Spot, type Thing } from '../src/letters/rules';

const use = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
const go = (to: RoomId): Move => ({ type: 'go', to });
/** Plays moves in a row; every one has to change something. */
function run(s: LettersState, ...moves: Move[]): LettersState {
  for (const m of moves) {
    const next = play(s, m).state;
    expect(next, JSON.stringify(m)).not.toEqual(s);
    s = next;
  }
  return s;
}
/** Follows the hints until `stop`, or out of the door. */
function follow(s: LettersState, stop: (s: LettersState) => boolean = (x) => x.won, limit = 120): LettersState {
  let steps = 0;
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    s = next;
    if (++steps > limit) throw new Error(`still inside after ${limit}: ${n.key}`);
  }
  return s;
}
const turns = (type: 'wheel' | 'dial', sets: string[], word: string): Move[] => [...word].flatMap((c, i) => Array.from({ length: sets[i]!.indexOf(c) }, (): Move => ({ type, i })));
const SPOTS: Spot[] = ['front-door', 'boxes', 'box7', 'notice', 'returned', 'map', 'lost', 'scale', 'bell', 'desk', 'blotter', 'typewriter', 'ribbon', 'lamp', 'mirror', 'stove', 'dead-door', 'calendar', 'pigeonholes', 'tom-letters', 'nell-letters', 'lemon-letter', 'sack', 'sign'];
const THINGS: Thing[] = ['matches', 'ribbon', 'blotter', 'lemon-letter', 'spare-key'];

describe('the dead letter office', () => {
  it('can be finished by the route in docs/the-dead-letter-office.md', () => {
    let s = run(newLetters(), use('lost'), go('office'), use('ribbon'), use('lamp', 'ribbon'), use('blotter'), use('mirror', 'blotter'), ...turns('wheel', WHEELS, STREET));
    expect(has(s, 'dead-door')).toBe(true);
    s = run(s, go('dead'), use('lemon-letter'), go('office'), use('stove', 'matches'), use('stove', 'lemon-letter'), go('counter'), ...turns('dial', DIALS, INITIALS));
    expect(s.bag).toContain('spare-key');
    expect(run(s, use('front-door', 'spare-key')).won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and nothing changes without words', () => {
    let wandered = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newLetters();
      const moves = Math.floor(rng() * 200);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        const m: Move = r < 0.15 ? (nextStep(s)?.move as Move) : r < 0.3 ? go(pick(['counter', 'office', 'dead'] as const)) : r < 0.36 ? { type: pick(['wheel', 'dial'] as const), i: pick([0, 1, 2]) } : r < 0.4 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) } : use(pick(SPOTS), rng() < 0.5 && s.bag.length ? pick(s.bag) : undefined);
        const res = play(s, m);
        if (m.type === 'use' && JSON.stringify(res.state) !== JSON.stringify(s) && !res.say) throw new Error(`silent: ${JSON.stringify(m)}`);
        s = res.state;
        if (new Set(s.bag).size !== s.bag.length || THINGS.some((t) => s.bag.includes(t) !== (where(s, t) === 'bag'))) throw new Error(`her bag is wrong after ${JSON.stringify(m)}`);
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
    let s = newLetters();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(15);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['ribbon', 'blotter', 'lemon', 'box', 'door']);
  });
});

describe('every trace is read the way it really is', () => {
  it('a blotter needs a mirror, a ribbon needs light, lemon ink needs heat', () => {
    const s = follow(newLetters(), (x) => x.bag.length === 3 && where(x, 'lemon-letter') === 'bag' && x.room === 'office');
    expect(play(s, use('lamp', 'blotter')).say).toContain('back to front');
    expect(play(s, use('mirror', 'ribbon')).say).toContain('light through them');
    expect(play(s, use('lamp', 'lemon-letter')).say).toContain('not warm enough');
    expect(play(s, use('stove', 'lemon-letter')).state).toBe(s);
  });

  it('the street on the lock is the one the post no longer goes to, and it says so in two places', () => {
    const s = newLetters();
    expect(play(s, use('returned')).say).toContain('Elm Street');
    expect(play(s, use('map')).say).toContain('Elm Street is now MILL LANE');
  });
});
