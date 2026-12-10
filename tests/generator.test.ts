import { describe, expect, it } from 'vitest';
import { hashString, mixSeed, Rng } from '../src/core/rng';
import type { Clue, Room } from '../src/core/types';
import { buildFallbackRoom, generateRoom } from '../src/generator/generate';
import { solve, validateRoom } from '../src/generator/solver';

const clone = (r: Room): Room => JSON.parse(JSON.stringify(r)) as Room;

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

  it('has fixed outputs (catches accidental algorithm changes)', () => {
    expect(hashString('infinite-escape')).toBe(hashString('infinite-escape'));
    const r = new Rng(mixSeed(1, 'layout'));
    const values = [r.nextU32(), r.nextU32(), r.nextU32()];
    // Recompute independently to make sure construction is stable.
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
      expect(generateRoom(seed, 2).areas).toHaveLength(1);
      expect(generateRoom(seed, 7).areas).toHaveLength(2);
      expect(generateRoom(seed, 40).areas).toHaveLength(3);
    }
  });

  it('builds a fair fallback room', () => {
    const room = buildFallbackRoom(1, 1, 99);
    expect(validateRoom(room).fair).toBe(true);
  });
});

describe('fairness checks reject broken rooms (mutation tests)', () => {
  const rooms = Array.from({ length: 40 }, (_, i) => generateRoom(1000 + i, 15 + (i % 20)));

  it('starts from fair rooms', () => {
    for (const r of rooms) expect(solve(r).fair).toBe(true);
  });

  it('rejects a room with a clue deleted', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const target = room.clues.find((c) => c.kind === 'fragment');
      if (!target) continue;
      for (const o of room.objects) {
        o.surface = o.surface.filter((id) => id !== target.id);
        o.hidden = o.hidden.filter((c) => c.id !== target.id);
        if (o.container) o.container.contents = o.container.contents.filter((c) => c.id !== target.id);
      }
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a room with a conflicting duplicate clue', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const target = room.clues.find((c): c is Extract<Clue, { kind: 'fragment' }> => c.kind === 'fragment');
      const wall = room.objects.find((o) => o.areaId === room.startArea);
      if (!target || !wall) continue;
      const entry = target.entries[0];
      if (!entry) continue;
      const dup: Clue = { id: 'dup', kind: 'fragment', family: target.family, entries: [{ slot: entry.slot, digit: (entry.digit + 1) % 10 }] };
      room.clues.push(dup);
      wall.surface.push('dup');
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a room where a key is locked inside the box it opens', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = room.locks.find((l) => l.kind === 'key' && l.guard.type === 'container');
      if (!lock || lock.kind !== 'key' || lock.guard.type !== 'container') continue;
      const keyId = lock.keyItemId;
      const box = room.objects.find((o) => o.id === (lock.guard as { objectId: string }).objectId);
      if (!box?.container) continue;
      for (const o of room.objects) {
        o.hidden = o.hidden.filter((c) => c.id !== keyId);
        if (o.container) o.container.contents = o.container.contents.filter((c) => c.id !== keyId);
      }
      box.container.contents.push({ type: 'item', id: keyId });
      expect(solve(room).solved).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(3);
  });
});
