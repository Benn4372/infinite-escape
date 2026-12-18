import { describe, expect, it } from 'vitest';
import { applyAction, initialState, peekClues } from '../src/core/play';
import type { CodeLock, Room, RoomState } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { deduceCode, solve } from '../src/generator/solver';
import { startAway } from '../src/ui/Puzzles';

const rooms: Room[] = Array.from({ length: 400 }, (_, i) => generateRoom(4100 + i, 1 + (i % 30)));
const codes = (room: Room) => room.locks.filter((l): l is CodeLock => l.kind === 'code');
const all = (room: Room): RoomState => ({ ...initialState(room), visitedAreas: room.areas.map((a) => a.id), knownClues: room.clues.map((c) => c.id) });
const orderOf = (l: CodeLock) => ('orderId' in l.scheme ? l.scheme.orderId : undefined);

describe('every lock takes more than one find', () => {
  it('none can be read straight off a single clue', () => {
    for (const room of rooms) {
      for (const l of codes(room)) {
        const s = l.scheme;
        const parts =
          s.type === 'mirror' || s.type === 'moon' || s.type === 'canvas' || // a pendulum and a page; paints and a window
           s.type === 'ink' || s.type === 'piano' || s.type === 'slidecolor' || // steam or light, a lens, keys and a tune, two slides
          (s.type === 'picture' && s.rings) ||
          (s.type === 'valves' && s.diagramId) ||
          (s.type === 'clock' && s.minuteId) ||
          orderOf(l);
        expect(parts, `${s.type} in seed ${room.runSeed}`).toBeTruthy();
      }
    }
  });

  it('a lock that goes by the flags gives nothing without them, and never hangs in their order already', () => {
    const kinds = new Set<string>();
    let twice = 0;
    for (const room of rooms) {
      const flags = room.objects.filter((o) => o.kind === 'bunting');
      const mine = codes(room).filter(orderOf);
      expect(flags).toHaveLength(mine.length ? 1 : 0);
      if (mine.length > 1) twice++;
      for (const l of mine) {
        kinds.add(l.scheme.type);
        const order = room.clues.find((c) => c.id === orderOf(l));
        if (order?.kind !== 'order') throw new Error('no order');
        const st = all(room);
        expect(deduceCode(room, st, l)).toBe(l.code);
        expect(deduceCode(room, { ...st, knownClues: st.knownClues.filter((c) => c !== order.id) }, l)).toBeNull();
        const s = l.scheme;
        const hung = s.type === 'picture' ? room.objects.filter((o) => o.tint).sort((a, b) => a.slot - b.slot).map((o) => o.tint) : s.type === 'volumes' ? room.objects.find((o) => o.id === s.rowId)?.books?.flatMap((b) => (b.color ? [b.color] : [])) : null;
        if (hung) {
          expect([...hung].sort()).toEqual([...order.colors].sort());
          expect(hung).not.toEqual(order.colors);
        }
      }
    }
    // Bottles beside the flags are only ever the ones to count.
    for (const room of rooms) {
      const flags = room.objects.find((o) => o.kind === 'bunting');
      const count = codes(room).find((l) => l.scheme.type === 'count');
      const counted = count?.scheme.type === 'count' ? count.scheme.areaId : undefined;
      if (flags && flags.areaId !== counted) expect(room.props.filter((p) => p.areaId === flags.areaId)).toEqual([]);
    }
    expect([...kinds].sort()).toEqual(['count', 'picture', 'tiles', 'volumes']);
    // Puzzles share the one find in a good part of houses.
    expect(twice / rooms.length).toBeGreaterThan(0.3);
  });

  it('two clocks have a hand each, in different rooms, and one alone tells nothing', () => {
    let n = 0;
    for (const room of rooms) {
      for (const l of codes(room)) {
        if (l.scheme.type !== 'clock') continue;
        n++;
        const [h, m] = [l.scheme.clockId, l.scheme.minuteId].map((id) => room.objects.find((o) => o.id === id));
        expect([h?.hand, m?.hand]).toEqual(['hour', 'minute']);
        expect(h?.areaId).not.toBe(m?.areaId);
        for (const o of [h, m]) expect(deduceCode(room, { ...all(room), knownClues: room.clues.map((c) => c.id).filter((c) => !o?.surface.includes(c)) }, l)).toBeNull();
      }
    }
    expect(n).toBeGreaterThan(30);
  });
});

describe('a lock', () => {
  it('is never already set to its answer when she first looks at it', () => {
    const join = (v: number[]) => v.join('');
    expect(join(startAway([1, 2, 3, 0], join, '1230'))).not.toBe('1230');
    expect(join(startAway([1, 4, 7, 2], join, '1472'))).not.toBe('1472');
    expect(startAway([1, 2, 3, 0], join, '0123')).toEqual([1, 2, 3, 0]);
  });
});

describe('looking through a keyhole', () => {
  it('in most houses one door cannot be opened without what its own keyhole shows', () => {
    let needed = 0;
    for (const room of rooms) {
      const walk = solve(room).walkthrough;
      const says = room.mechanics.includes('keyhole-part');
      if (!says) continue;
      needed++;
      let st = initialState(room);
      let found = false;
      for (const a of walk) {
        if (a.type === 'enter-code') {
          const lock = room.locks.find((l) => l.id === a.lockId);
          const g = lock?.guard;
          const door = g?.type === 'connector' ? room.connectors.find((c) => c.id === g.connectorId) : undefined;
          const far = door?.from === st.currentArea ? door?.to : door?.from;
          // Seen through this door, not from inside the room behind it, and needed for this very lock.
          const through = far && !st.visitedAreas.includes(far) ? peekClues(room, far) : [];
          if (lock?.kind === 'code' && through.length) {
            expect(through.every((c) => st.knownClues.includes(c))).toBe(true);
            if (deduceCode(room, { ...st, knownClues: st.knownClues.filter((c) => !through.includes(c)) }, lock) === null) found = true;
          }
        }
        st = applyAction(room, st, a).state;
      }
      expect(found, `seed ${room.runSeed}`).toBe(true);
    }
    expect(needed / rooms.length).toBeGreaterThan(0.6);
    expect(needed / rooms.length).toBeLessThan(0.85);
  });
});
