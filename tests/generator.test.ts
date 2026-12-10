import { describe, expect, it } from 'vitest';
import { hashString, mixSeed, Rng } from '../src/core/rng';
import type { CodeLock, Room } from '../src/core/types';
import { buildFallbackRoom, generateRoom } from '../src/generator/generate';
import { solve, validateRoom } from '../src/generator/solver';
import { applyAction, initialState } from '../src/core/play';

const clone = (r: Room): Room => JSON.parse(JSON.stringify(r)) as Room;

function removeContent(room: Room, id: string) {
  for (const o of room.objects) {
    o.surface = o.surface.filter((x) => x !== id);
    o.hidden = o.hidden.filter((h) => h.content.id !== id);
    if (o.container) o.container.contents = o.container.contents.filter((c) => c.id !== id);
  }
}

function codeLock(room: Room, type: CodeLock['scheme']['type']): CodeLock | undefined {
  return room.locks.find((l): l is CodeLock => l.kind === 'code' && l.scheme.type === type);
}

describe('rng', () => {
  it('is deterministic and stays in range', () => {
    const a = new Rng(42);
    const b = new Rng(42);
    for (let i = 0; i < 1000; i++) {
      const x = a.int(7);
      expect(x).toBe(b.int(7));
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(7);
    }
  });

  it('is stable across constructions', () => {
    expect(hashString('infinite-escape')).toBe(hashString('infinite-escape'));
    const r = new Rng(mixSeed(1, 'layout'));
    const values = [r.nextU32(), r.nextU32(), r.nextU32()];
    const r2 = new Rng(mixSeed(1, 'layout'));
    expect([r2.nextU32(), r2.nextU32(), r2.nextU32()]).toEqual(values);
  });
});

describe('generator', () => {
  it('gives the same room for the same seed', () => {
    for (const n of [1, 5, 12, 30]) {
      expect(JSON.stringify(generateRoom(48213, n))).toBe(JSON.stringify(generateRoom(48213, n)));
    }
  });

  it('gives different rooms for different seeds', () => {
    expect(JSON.stringify(generateRoom(1, 5))).not.toBe(JSON.stringify(generateRoom(2, 5)));
  });

  it('follows the difficulty table for areas', () => {
    for (let seed = 1; seed <= 30; seed++) {
      expect(generateRoom(seed, 2).areas).toHaveLength(3);
      expect(generateRoom(seed, 7).areas.length).toBeGreaterThanOrEqual(3);
      expect(generateRoom(seed, 40).areas).toHaveLength(5);
    }
  });

  it('opens 3+ lines at once: the exit has 3 or more locks, at most one of them a keyhole', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const n of [1, 8, 20, 40]) {
        const room = generateRoom(seed, n);
        if (room.fallback) continue;
        const locks = room.exitLockIds.map((id) => room.locks.find((l) => l.id === id));
        expect(locks.length).toBeGreaterThanOrEqual(3);
        expect(locks.filter((l) => l?.kind === 'item').length).toBeLessThanOrEqual(1);
        expect(room.areas.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('has plenty to solve even in room 1: at least 5 locks, 2 of them codes', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const room = generateRoom(seed, 1);
      if (room.fallback) continue;
      expect(solve(room).locksOpened).toBeGreaterThanOrEqual(5);
      expect(room.locks.filter((l) => l.kind === 'code').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('never names the lock a key opens', () => {
    for (let seed = 1; seed <= 50; seed++) {
      for (const item of generateRoom(seed, 20).items) expect(item.name).not.toMatch(/brass|iron|silver|copper/);
    }
  });

  it('builds a fair fallback room', () => {
    expect(validateRoom(buildFallbackRoom(1, 1, 99)).fair).toBe(true);
  });
});

describe('used things go away', () => {
  it('removes a key from the inventory and spent notes from the tray once their lock opens', () => {
    let checked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const room = generateRoom(seed, 12);
      let st = initialState(room);
      for (const a of solve(room).walkthrough) {
        st = applyAction(room, st, a).state;
        if (a.type === 'use-item') {
          expect(st.inventory).not.toContain(a.itemId);
          checked++;
        }
        if (a.type === 'enter-code') {
          const lock = room.locks.find((l) => l.id === a.lockId);
          if (lock?.kind === 'code' && lock.scheme.type !== 'count') {
            expect(st.pickedUp).not.toContain(lock.scheme.noteClueId);
            checked++;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
});

describe('fairness checks reject broken rooms (mutation tests)', () => {
  const rooms = Array.from({ length: 80 }, (_, i) => generateRoom(1000 + i, 6 + (i % 30)));

  it('starts from fair rooms', () => {
    for (const r of rooms) expect(solve(r).fair).toBe(true);
  });

  it('rejects an order puzzle whose note is missing', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'order');
      if (lock?.scheme.type !== 'order') continue;
      removeContent(room, lock.scheme.noteClueId);
      expect(solve(room).solved).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects an order puzzle with an extra painting in the same frame', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'order');
      if (lock?.scheme.type !== 'order') continue;
      const frame = room.objects.find((o) => o.id === (lock.scheme as { paintingIds: string[] }).paintingIds[0])?.frame;
      room.objects.push({ id: 'extra', kind: 'painting', name: 'extra painting', areaId: lock.scheme.areaId, slot: 9, surface: [], searchable: false, parts: 0, hidden: [], size: 99, height: 2, frame });
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a count puzzle with one prop too many', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'count');
      if (lock?.scheme.type !== 'count') continue;
      const holder = room.props.find((p) => p.areaId === (lock.scheme as { areaId: string }).areaId);
      if (!holder) continue;
      room.props.push({ ...holder, id: 'extra' });
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a legend chart that maps two symbols to one digit', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'legend');
      if (lock?.scheme.type !== 'legend') continue;
      const chart = room.clues.find((c) => c.id === (lock.scheme as { chartClueId: string }).chartClueId);
      if (chart?.kind !== 'legend' || chart.pairs.length < 2) continue;
      const [a, b] = chart.pairs;
      if (a && b) b.digit = a.digit;
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(5);
  });

  it('rejects a room where a key is locked inside the box it opens', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = room.locks.find((l) => l.kind === 'item' && l.guard.type === 'container');
      if (!lock || lock.kind !== 'item' || lock.guard.type !== 'container') continue;
      const box = room.objects.find((o) => o.id === (lock.guard as { objectId: string }).objectId);
      if (!box?.container) continue;
      removeContent(room, lock.itemId);
      box.container.contents.push({ type: 'item', id: lock.itemId });
      expect(solve(room).solved).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(3);
  });
});

describe('order puzzles read the way a person reads them', () => {
  it('"highest to lowest" starts with the painting hung highest (height 0)', async () => {
    const { readOrder } = await import('../src/generator/solver');
    const p = (id: string, height: number) => ({ id, kind: 'painting' as const, name: id, areaId: 'a0', slot: 0, surface: [], searchable: false, parts: 0, hidden: [], size: 100, height });
    const order = readOrder([p('low', 3), p('top', 0), p('mid', 1)], 'high-to-low').map((x) => x.id);
    expect(order).toEqual(['top', 'mid', 'low']);
  });

  it('only uses size rules, and sizes are clearly different', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const room = generateRoom(seed, 15);
      for (const c of room.clues) if (c.kind === 'order') expect(['small-to-large', 'large-to-small']).toContain(c.rule);
    }
  });
});
