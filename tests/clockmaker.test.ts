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
  // Parlour: the loose handle on the stove, and the slide in the vase.
  { type: 'take', contentId: 'handle' },
  { type: 'search', objectId: 'p-vase' },
  { type: 'take', contentId: 'slide-pictures' },
  // Study: the bookcase slides aside; the iron key opens the cupboard.
  { type: 'move', areaId: 'study' },
  { type: 'reveal', objectId: 's-books' },
  { type: 'take', contentId: 'iron-key' },
  { type: 'use-item', lockId: 'l-cupboard', itemId: 'iron-key' },
  { type: 'take', contentId: 'screwdriver' },
  // The time in the painting opens the strongbox.
  { type: 'enter-code', lockId: 'l-box', code: '415' },
  { type: 'take', contentId: 'slide-rings' },
  // Workshop: handle on the spindle, screwdriver, crowbar, key.
  { type: 'use-item', lockId: 'l-workshop', itemId: 'handle' },
  { type: 'move', areaId: 'workshop' },
  { type: 'use-item', lockId: 'l-panel', itemId: 'screwdriver' },
  { type: 'take', contentId: 'crowbar' },
  { type: 'use-item', lockId: 'l-barrel', itemId: 'crowbar' },
  { type: 'take', contentId: 'exit-key' },
  // Back to the front door.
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

  it("does not open the strongbox at the real clocks' times", () => {
    const s = play(room, [{ type: 'move', areaId: 'study' }]);
    for (const c of ['1005', '1200']) expect(applyAction(room, s, { type: 'enter-code', lockId: 'l-box', code: c }).outcome).toBe('wrong');
  });

  it('does not open the exit wheels from the row of paintings', () => {
    const s = initialState(room);
    // The three paintings in a row, boat, sun, bird, read either way round.
    for (const c of [code('boat', 'sun', 'bird'), code('bird', 'sun', 'boat')]) {
      expect(applyAction(room, s, { type: 'enter-code', lockId: 'l-wheels', code: c }).outcome).toBe('wrong');
    }
  });

  it('keeps the Workshop shut until the handle is on the spindle', () => {
    const s = play(room, [{ type: 'move', areaId: 'study' }]);
    expect(applyAction(room, s, { type: 'move', areaId: 'workshop' }).outcome).toBe('locked');
  });

  it('matches the slides to the exit wheels by ring color', () => {
    const wheels = room.locks.find((l) => l.id === 'l-wheels');
    const slide = room.clues.find((c) => c.kind === 'slide');
    if (wheels?.kind !== 'code' || wheels.scheme.type !== 'picture' || slide?.kind !== 'slide') throw new Error('missing pieces');
    const { rings = [], motifs } = wheels.scheme;
    rings.forEach((ring, i) => expect(slide.marks.find((m) => m.ring === ring)?.motif).toBe(motifs[i]));
    expect(wheels.code).toBe(motifs.map((m) => String(MOTIFS.indexOf(m))).join(''));
  });

  it('never puts two things in one place on the wall or the floor', () => {
    const taken = new Set<string>();
    for (const o of room.objects) {
      expect(o.slot).toBeLessThan(SLOTS_PER_AREA);
      for (const layer of layersUsed(o.kind)) {
        const key = `${o.areaId}:${o.slot}:${layer}`;
        expect(taken.has(key), key).toBe(false);
        taken.add(key);
      }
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
