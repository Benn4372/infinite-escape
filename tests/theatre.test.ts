import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { emptyState, reduce } from '../src/core/state';
import { decodeSave, encodeSave } from '../src/save/saveService';
import { LOOKS, placesIn } from '../src/theatre/scenes';
import { boxLit, has, newTheatre, nextStep, play, where, type Move, type RoomId, type Spot, type TheatreState, type Thing } from '../src/theatre/rules';

const use = (spot: Spot, item?: Thing): Move => ({ type: 'use', spot, item });
const go = (to: RoomId): Move => ({ type: 'go', to });
/** Plays moves in a row; every one has to change something. */
function run(s: TheatreState, ...moves: Move[]): TheatreState {
  for (const m of moves) {
    const next = play(s, m).state;
    expect(next, JSON.stringify(m)).not.toEqual(s);
    s = next;
  }
  return s;
}
/** Follows the hints until `stop`, or out of the theatre. */
function follow(s: TheatreState, stop: (s: TheatreState) => boolean = (x) => x.won, limit = 220): { s: TheatreState; steps: number } {
  let steps = 0;
  while (!stop(s)) {
    const n = nextStep(s);
    if (!n) throw new Error('no hint');
    const next = play(s, n.move).state;
    if (JSON.stringify(next) === JSON.stringify(s)) throw new Error(`hint ${n.key} did nothing: ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
    s = next;
    if (++steps > limit) throw new Error(`still inside after ${limit}: ${n.key} ${JSON.stringify(n.move)} ${JSON.stringify(s)}`);
  }
  return { s, steps };
}
const SPOTS: Spot[] = ['box', 'rope-harbor', 'rope-forest', 'rope-roofs', 'wind', 'rain', 'snow', 'arc-lamp', 'script', 'pot', 'stage-door', 'trunk', 'jar', 'mirror', 'globe', 'trap-bolt', 'heap', 'fallen', 'brush', 'mark-L', 'mark-C', 'mark-R', 'company', 'beach', 'sailor', 'oar', 'door', 'wheel', 'lens', 'nest', 'trees', 'acorns', 'ferns', 'stump', 'chimney', 'lady', 'window'];
const THINGS: Thing[] = ['sandbag', 'acorns', 'wheel', 'brush', 'silk', 'jar', 'mirror', 'oar', 'pot', 'scissors', 'anchor-heart', 'lamp-heart', 'snow'];

describe('the last act', () => {
  it('can be finished by the route in docs/the-last-act.md', () => {
    let s = run(newTheatre(), go('stage'), go('wings'), use('rope-forest'), go('stage'), use('oar'), use('beach', 'sandbag'), go('wings'), use('rope-forest', 'sandbag'), use('pot'));
    // Wind brings down the acorns, and the acorns make rain.
    s = run(s, use('rope-forest'), use('wind'), go('stage'), use('acorns'), use('mark-L', 'pot'), go('wings'), use('rain', 'acorns'), use('rain'), go('stage'), use('nest'));
    // A handle for the lighthouse, and its wheel for the last rope.
    s = run(s, go('wings'), go('below'), use('brush'), use('trap-bolt'), go('wings'), use('rope-harbor'), go('stage'), use('door', 'brush'), use('wheel'), go('wings'), use('rope-roofs', 'wheel'), use('rope-roofs'));
    s = run(s, go('stage'), use('chimney', 'oar'), go('wings'), go('below'), use('fallen'), use('trap-bolt'));
    s = run(s, go('wings'), go('dressing'), use('trunk'), use('jar'), use('mirror'), go('wings'), use('arc-lamp', 'silk'), use('rope-forest'), use('rain'), go('stage'), use('ferns', 'jar'));
    s = run(s, go('wings'), use('rope-harbor'), go('stage'), use('sailor', 'lamp-heart'), use('sailor', 'scissors'), use('lens', 'jar'), use('mark-C', 'mirror'), use('mark-C'), use('mark-C'), go('seats'));
    expect(boxLit(s)).toBe(true);
    s = run(s, use('box'), go('stage'), go('wings'), use('wind'), go('stage'), use('mark-L'), use('mark-R', 'pot'), go('wings'), use('rain'), use('rope-roofs'), go('stage'), use('lady', 'anchor-heart'), use('lady', 'scissors'));
    s = run(s, go('wings'), use('script', 'scissors'), use('snow', 'snow'), use('rope-roofs'), use('snow'));
    expect(s.won).toBe(false);
    s = run(s, go('stage'));
    expect(s.won).toBe(true);
  });

  it('has a sure hint from anywhere she can wander to, and never shuts her in', () => {
    let wandered = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const source = new Rng(seed);
      const rng = () => source.nextU32() / 2 ** 32;
      const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)] as T;
      let s = newTheatre();
      const moves = Math.floor(rng() * 500);
      for (let i = 0; i < moves && !s.won; i++) {
        const r = rng();
        const m: Move = r < 0.14 ? (nextStep(s)?.move as Move) : r < 0.34 ? go(pick(['seats', 'wings', 'stage', 'dressing', 'below'] as const)) : r < 0.38 && s.bag.length > 1 ? { type: 'join', a: pick(s.bag), b: pick(s.bag) } : use(pick(SPOTS), rng() < 0.5 && s.bag.length ? pick(s.bag) : undefined);
        s = play(s, m).state;
        // Nothing is ever in two places, or lost. (A plain check: `expect` a million times over takes a minute.)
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
    let s = newTheatre();
    while (!s.won) {
      const n = nextStep(s);
      if (!n) throw new Error('no hint');
      keys.add(n.key);
      for (const t of n.say) expect(t.length).toBeGreaterThan(20);
      s = play(s, n.move).state;
    }
    expect([...keys]).toEqual(['sand', 'acorns', 'handle', 'wheel', 'chimney', 'nest', 'sailor', 'fireflies', 'beam', 'lady', 'snow']);
    expect(nextStep(s)).toBeNull();
  });
});

describe('when nothing comes of it', () => {
  it('a spot that has been emptied, or the wrong thing on it, shakes; looking at something does not', () => {
    const s = run(newTheatre(), go('stage'), go('wings'));
    expect(play(s, use('stage-door')).fx).toBe('no');
    const took = run(s, use('pot'));
    expect(play(took, use('pot')).fx).toBe('empty');
    expect(play(took, use('script', 'pot')).fx).toBe('empty');
  });

  it('the bag fills anywhere on the beach, crosses and all', () => {
    const s = run(newTheatre(), go('stage'), go('wings'), use('rope-forest'), go('stage'));
    for (const spot of ['beach', 'mark-L', 'mark-C', 'mark-R'] as Spot[]) expect(has(run(s, use(spot, 'sandbag')), 'sand')).toBe(true);
  });
});

describe('what is painted changes, what stands on the stage stays', () => {
  it('the vine grows in the rain, folds in the wind, and is there in every place', () => {
    const s = follow(newTheatre(), (x) => has(x, 'rain-drum')).s;
    const wings = s.room === 'wings' ? s : run(s, go('wings'));
    let v = run(wings, use('pot'), go('stage'), use('mark-L', 'pot'), go('wings'), use('rain'));
    expect(v.grown).toBe(true);
    v = run(v, use('rope-harbor'));
    expect(where(v, 'pot')).toBe('L');
    expect(v.grown).toBe(true);
    // Too tall to carry until the wind has dried it.
    expect(play(run(v, go('stage')), use('mark-L')).state.bag).not.toContain('pot');
    v = run(v, use('wind'), go('stage'), use('mark-L'));
    expect(v.bag).toContain('pot');
  });

  it('the middle of every place is the trapdoor', () => {
    const s = follow(newTheatre(), (x) => has(x, 'fire-out') && x.bag.includes('oar')).s;
    let shut = { ...s, trapOpen: false, room: 'stage' as const, drop: 'roofs' as const };
    shut = { ...run(shut, use('chimney', 'oar')), trapOpen: false } as typeof shut;
    expect(where(shut, 'lamp-heart')).toBe('trap');
    expect(where(run({ ...shut, room: 'below' }, use('trap-bolt')), 'lamp-heart')).toBe('fallen');
    // Anything stood on an open trap goes the same way, and can be had back.
    const open = run({ ...shut, bag: [...shut.bag, 'mirror'], at: { ...shut.at, mirror: 'bag' }, trapOpen: true }, use('mark-C', 'mirror'));
    expect(where(open, 'mirror')).toBe('fallen');
  });
});

describe('the two of them', () => {
  it('need each other’s hearts, and she comes down only to him', () => {
    const s = follow(newTheatre(), (x) => x.bag.includes('anchor-heart')).s;
    // The story as it would be had she been reached first.
    const at = { ...s, room: 'stage' as const, drop: 'roofs' as const, grown: true, at: { ...s.at, pot: 'R' as const }, bag: [...s.bag.filter((t) => t !== 'pot'), 'scissors'].filter((t, i, a) => a.indexOf(t) === i) as Thing[], flags: s.flags.filter((f) => f !== 'he-free') };
    expect(play(at, use('lady', 'scissors')).say).toContain('nothing inside her');
    const awake = run(at, use('lady', 'anchor-heart'));
    expect(play(awake, use('lady', 'scissors')).say).toContain('nobody to climb down to');
    expect(has(run({ ...awake, flags: [...awake.flags, 'he-free'] }, use('lady', 'scissors')), 'she-free')).toBe(true);
  });

  it('the last page of the script says what the last act wants, and stays readable after the cutting', () => {
    const cut = follow(newTheatre(), (x) => has(x, 'cut')).s;
    const page = play({ ...cut, room: 'wings' }, use('script')).say ?? '';
    for (const word of ['places', 'Night', 'snow']) expect(page).toContain(word);
  });

  it('the last act wants a bare stage, night and snow, all three', () => {
    const end = follow(newTheatre()).s;
    const set = { ...end, won: false, room: 'wings' as const };
    expect(play(set, go('stage')).state.won).toBe(true);
    for (const wrong of [{ drop: 'roofs' as const }, { night: false }, { weather: 'rain' as const }]) expect(play({ ...set, ...wrong }, go('stage')).state.won).toBe(false);
  });
});

describe('in the game', () => {
  it('each game keeps its own progress, and all are saved', () => {
    let s = reduce(emptyState(), { type: 'new-run', runSeed: 5 });
    const room = s.room;
    s = reduce(s, { type: 'open-game', mode: 'house', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: { type: 'go', to: 'garden' } });
    s = reduce(s, { type: 'open-game', mode: 'theatre', runSeed: 1 });
    s = reduce(s, { type: 'scene', move: { type: 'go', to: 'stage' } });
    s = reduce(s, { type: 'tick', ms: 4000 });
    const back = decodeSave(encodeSave(s, 0)) ?? emptyState();
    expect(back.screen).toBe('room');
    expect(back.theatre?.s.room).toBe('stage');
    expect(back.theatre?.ms).toBe(4000);
    expect(back.clock?.s.room).toBe('garden');
    expect(back.clock?.ms).toBe(0);
    expect(reduce(back, { type: 'open-game', mode: 'infinite', runSeed: 9 }).room).toEqual(room);
    expect(reduce(back, { type: 'restart-scene', mode: 'theatre' }).clock?.s.room).toBe('garden');
  });

  it('a save from before there was a theatre still opens', () => {
    const { theatre: _none, ...old } = reduce(reduce(emptyState(), { type: 'new-run', runSeed: 5 }), { type: 'open-game', mode: 'house', runSeed: 1 });
    const back = decodeSave(encodeSave(old as ReturnType<typeof emptyState>, 0));
    expect(back?.screen).toBe('room');
    expect(back?.clock).not.toBeNull();
    expect(back?.theatre).toBeNull();
  });

  it('every step of the hints has a spot to click, in the room or looking closer', () => {
    let s = newTheatre();
    while (!s.won) {
      const m = nextStep(s)?.move as Move;
      const places = placesIn(s);
      for (const p of places) if (p.in) expect(LOOKS[p.in]?.room).toBe(s.room);
      const found = m.type === 'join' || places.some((p) => (m.type === 'use' ? p.spot === m.spot : p.move?.to === m.to));
      expect(found, JSON.stringify(m)).toBe(true);
      s = play(s, m).state;
    }
  });

  it('says what each place is like only the first time she steps into it', () => {
    const first = play(newTheatre(), go('stage'));
    expect(first.say).toContain('salt');
    expect(play(run(first.state, go('wings')), go('stage')).say).toBeNull();
  });
});
