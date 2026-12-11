import { describe, expect, it } from 'vitest';
import { MOTIFS } from '../src/core/markers';
import { applyAction, initialState, type PlayAction } from '../src/core/play';
import { emptyState, reduce } from '../src/core/state';
import type { Room, RoomState } from '../src/core/types';
import { clockmakerHouse } from '../src/levels/clockmaker';
import { decodeSave, encodeSave } from '../src/save/saveService';
import { SLOTS_PER_AREA, layersUsed } from '../src/generator/layout';

const code = (...m: (typeof MOTIFS)[number][]) => m.map((x) => String(MOTIFS.indexOf(x))).join('');

/** The intended route through the house. */
const WALKTHROUGH: PlayAction[] = [
  // Parlour: the loose handle on the stove.
  { type: 'take', contentId: 'handle' },
  // Study: the bookcase slides aside on the iron key; a screwdriver in the desk.
  { type: 'move', areaId: 'study' },
  { type: 'reveal', objectId: 's-books' },
  { type: 'take', contentId: 'iron-key' },
  { type: 'search', objectId: 's-desk', part: 1 },
  { type: 'take', contentId: 'screwdriver' },
  // The time in the painting opens the strongbox.
  { type: 'enter-code', lockId: 'l-box', code: '415' },
  { type: 'take', contentId: 'slide-rings' },
  // Down through the trapdoor for the ladder.
  { type: 'move', areaId: 'parlour' },
  { type: 'use-item', lockId: 'l-trap', itemId: 'iron-key' },
  { type: 'move', areaId: 'cellar' },
  { type: 'open', objectId: 'c-cupboard' },
  { type: 'take', contentId: 'ladder' },
  // Back up; the handle winds the dumbwaiter up to the Study.
  { type: 'move', areaId: 'parlour' },
  { type: 'move', areaId: 'study' },
  { type: 'use-item', lockId: 'l-lift', itemId: 'handle' },
  { type: 'take', contentId: 'exit-key' },
  // The ladder under the ceiling hatch; the screwdriver on the attic cabinet.
  { type: 'use-item', lockId: 'l-ladder', itemId: 'ladder' },
  { type: 'move', areaId: 'attic' },
  { type: 'use-item', lockId: 'l-panel', itemId: 'screwdriver' },
  { type: 'take', contentId: 'slide-pictures' },
  // Down and out through the front door.
  { type: 'move', areaId: 'study' },
  { type: 'move', areaId: 'parlour' },
  { type: 'enter-code', lockId: 'l-wheels', code: code('bird', 'fish', 'boat') },
  { type: 'use-item', lockId: 'l-exit-key', itemId: 'exit-key' },
];

function play(room: Room, actions: PlayAction[], from: RoomState = initialState(room)): RoomState {
  let s = from;
  for (const a of actions) {
    const res = applyAction(room, s, a);
    expect(res.outcome, JSON.stringify(a)).toBe('ok');
    s = res.state;
  }
  return s;
}

describe("The Clockmaker's House", () => {
  const room = clockmakerHouse();

  it('can be escaped by the intended route', () => {
    expect(play(room, WALKTHROUGH).escaped).toBe(true);
  });

  it('only escapes at the very last step', () => {
    const s = play(room, WALKTHROUGH.slice(0, -1));
    expect(s.escaped).toBe(false);
  });

  it('keeps the Cellar shut until the trapdoor is unlocked, and the Attic out of reach without the ladder', () => {
    expect(applyAction(room, initialState(room), { type: 'move', areaId: 'cellar' }).outcome).toBe('locked');
    const s = play(room, [{ type: 'move', areaId: 'study' }]);
    expect(applyAction(room, s, { type: 'move', areaId: 'attic' }).outcome).toBe('locked');
  });

  it('never repeats a kind of puzzle; two keys come by different routes', () => {
    const kinds = room.locks.map((l) => (l.kind === 'code' ? l.scheme.type : l.fixture)).filter((k) => k !== 'keyhole' && k !== 'padlock');
    expect(new Set(kinds).size).toBe(kinds.length);
    const keys = room.items.filter((i) => i.kind === 'key');
    expect(keys.length).toBe(2);
    // How each key is reached: behind moved furniture, in a container behind a lock, in a drawer...
    const route = (id: string) => {
      const o = room.objects.find((x) => x.secret?.some((c) => c.id === id) || x.container?.contents.some((c) => c.id === id) || x.hidden.some((h) => h.content.id === id));
      if (!o) return 'nowhere';
      if (o.secret?.some((c) => c.id === id)) return 'hidden';
      const lock = room.locks.find((l) => l.id === o.container?.lockId);
      return `${o.kind}:${lock?.kind === 'item' ? lock.fixture : lock?.kind ?? 'none'}`;
    };
    const routes = keys.map((k) => route(k.id));
    expect(routes).not.toContain('nowhere');
    expect(new Set(routes).size).toBe(keys.length);
  });

  it('uses every way between floors: a trapdoor, a ladder hatch and a dumbwaiter', () => {
    expect(room.connectors.filter((c) => c.kind === 'hatch').length).toBe(2);
    expect(new Set(room.areas.map((a) => a.floor)).size).toBe(3);
    expect(room.objects.some((o) => o.kind === 'dumbwaiter' && o.container)).toBe(true);
    expect(room.objects.some((o) => o.shaftOf)).toBe(true);
  });

  it("does not open the strongbox at the times on the working clock's face", () => {
    const s = play(room, [{ type: 'move', areaId: 'study' }]);
    for (const c of ['1200', '1005', '315']) expect(applyAction(room, s, { type: 'enter-code', lockId: 'l-box', code: c }).outcome).toBe('wrong');
  });

  it('matches the slides to the exit wheels by ring color', () => {
    const wheels = room.locks.find((l) => l.id === 'l-wheels');
    const slide = room.clues.find((c) => c.kind === 'slide');
    if (wheels?.kind !== 'code' || wheels.scheme.type !== 'picture' || slide?.kind !== 'slide') throw new Error('missing pieces');
    const { rings = [], motifs } = wheels.scheme;
    rings.forEach((ring, i) => expect(slide.marks.find((m) => m.ring === ring)?.motif).toBe(motifs[i]));
    expect(wheels.code).toBe(motifs.map((m) => String(MOTIFS.indexOf(m))).join(''));
  });

  it('never puts two things in one place, and keeps the spot under each hatch clear', () => {
    const taken = new Set<string>();
    for (const o of room.objects) {
      expect(o.slot).toBeLessThan(SLOTS_PER_AREA);
      for (const layer of layersUsed(o.kind)) {
        const key = `${o.areaId}:${o.slot}:${layer}`;
        expect(taken.has(key), key).toBe(false);
        taken.add(key);
      }
    }
    // The ladder below a hatch stands in its slot, wall and floor.
    for (const c of room.connectors.filter((x) => x.kind === 'hatch')) {
      for (const layer of ['wall', 'floor']) expect(taken.has(`${c.to}:${c.slot}:${layer}`), `${c.id} ${layer}`).toBe(false);
    }
  });
});

describe('two games on one save', () => {
  it('keeps each game where she left it when switching', () => {
    let s = reduce(emptyState(), { type: 'open-game', mode: 'infinite', runSeed: 42 });
    expect(s.mode).toBe('infinite');
    const infiniteRoom = s.room;
    s = reduce(s, { type: 'to-title' });
    s = reduce(s, { type: 'open-game', mode: 'house', runSeed: 1 });
    expect(s.mode).toBe('house');
    s = reduce(s, { type: 'play', action: { type: 'take', contentId: 'handle' } });
    // Saved and reloaded in between.
    s = decodeSave(encodeSave(reduce(s, { type: 'to-title' }), 0)) ?? s;
    s = reduce(s, { type: 'open-game', mode: 'infinite', runSeed: 99 });
    expect(s.room).toEqual(infiniteRoom);
    s = reduce(s, { type: 'open-game', mode: 'house', runSeed: 99 });
    expect(s.roomState?.inventory).toContain('handle');
  });

  it('escapes the house through the reducer and offers no next room', () => {
    let s = reduce(emptyState(), { type: 'open-game', mode: 'house', runSeed: 1 });
    for (const action of WALKTHROUGH) s = reduce(s, { type: 'play', action });
    expect(s.screen).toBe('escaped');
    expect(reduce(s, { type: 'next-room' })).toBe(s);
  });
});
