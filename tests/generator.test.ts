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
    if (o.secret) o.secret = o.secret.filter((c) => c.id !== id);
    if (o.loose) o.loose = o.loose.filter((c) => c.id !== id);
    if (o.container) o.container.contents = o.container.contents.filter((c) => c.id !== id);
    if (o.held) o.held = o.held.filter((c) => c.id !== id);
    if (o.out) o.out = o.out.filter((c) => c.id !== id);
  }
  for (const u of [...(room.uses ?? []), ...(room.reactions ?? [])]) if (u.reveals) u.reveals = u.reveals.filter((c) => c.id !== id);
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

  it('is as hard in room 1 as in any later room: five or six areas, two drawings, and plenty to work out', () => {
    for (const n of [1, 2, 8, 20, 40]) {
      let actions = 0;
      for (let seed = 1; seed <= 40; seed++) {
        const room = generateRoom(seed, n);
        expect(room.fallback).toBe(false);
        expect([5, 6]).toContain(room.areas.length);
        expect(room.mechanics.filter((m) => ['steam-code', 'shadow-code', 'letter-code', 'night-code'].includes(m))).toHaveLength(2);
        const walk = solve(room);
        expect(walk.locksOpened + (room.uses?.length ?? 0)).toBeGreaterThanOrEqual(16);
        actions += walk.walkthrough.length;
      }
      expect(actions / 40).toBeGreaterThan(45);
    }
  });

  it('has nothing to search that is empty, and only a few things to search in any one room', () => {
    const per: number[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      const room = generateRoom(seed, 1 + (seed % 40));
      for (const o of room.objects) {
        if (o.searchable) expect(o.hidden.length, `${o.kind} in seed ${seed}`).toBeGreaterThan(0);
        if (o.container) expect(o.container.contents.length, `${o.kind} in seed ${seed}`).toBeGreaterThan(0);
        if (o.kind === 'rug') expect(o.secret?.length).toBeGreaterThan(0);
      }
      for (const a of room.areas) per.push(room.objects.filter((o) => o.areaId === a.id && (o.searchable || o.container || o.secret?.length)).length);
    }
    expect(per.reduce((x, y) => x + y, 0) / per.length).toBeLessThan(2);
    expect(per.filter((n) => n > 4).length / per.length).toBeLessThan(0.03);
  });

  it('opens several lines at once: the exit has 3 locks, at most two keyholes, and something drawn in steam or light', () => {
    for (let seed = 1; seed <= 60; seed++) {
      for (const n of [1, 8, 20, 40]) {
        const room = generateRoom(seed, n);
        if (room.fallback) continue;
        const locks = room.exitLockIds.map((id) => room.locks.find((l) => l.id === id));
        expect(locks.length).toBe(3);
        expect(locks.some((l) => l?.kind === 'code' && l.scheme.type === 'mirror')).toBe(true);
        expect(locks.filter((l) => l?.kind === 'item').length).toBeLessThanOrEqual(2);
      }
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
  it('removes a key or tool from the inventory once its lock opens', () => {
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
      }
    }
    expect(checked).toBeGreaterThan(10);
  });
});

const rooms = Array.from({ length: 700 }, (_, i) => generateRoom(1000 + i, 6 + (i % 30)));

describe('observation puzzles', () => {
  it('keys carry no shapes to match: each fits one lock, and no two look the same', () => {
    let keys = 0;
    for (const room of rooms) {
      expect(new Set(room.items.map((i) => i.name)).size).toBe(room.items.length);
      for (const item of room.items) {
        expect(item.emblem).toBeUndefined();
        const fits = room.locks.filter((l) => l.kind === 'item' && (l.itemIds ?? [l.itemId]).includes(item.id));
        // A set piece's things are used, not fitted: the kettle of water serves the vase and the stove.
        const used = (room.uses ?? []).filter((u) => u.item === item.id || u.with === item.id);
        if (used.length) expect(fits).toHaveLength(0);
        else expect(fits).toHaveLength(1);
        if (item.kind === 'key') keys++;
      }
      for (const l of room.locks) if (l.kind === 'item') expect(l.emblem).toBeUndefined();
    }
    expect(keys).toBeGreaterThan(50);
  });

  it('picture wheels match the paintings of one area, left to right, and nothing else hangs there', () => {
    let tested = 0;
    for (const room of rooms) {
      const lock = codeLock(room, 'picture');
      if (lock?.scheme.type !== 'picture' || lock.scheme.rings) continue;
      const s = lock.scheme;
      const row = room.objects.filter((o) => o.kind === 'painting' && o.areaId === s.areaId).sort((a, b) => a.slot - b.slot);
      expect(row.map((o) => o.motif)).toEqual(s.motifs);
      for (const m of s.motifs) expect(room.objects.filter((o) => o.motif === m)).toHaveLength(1);
      tested++;
    }
    expect(tested).toBeGreaterThan(20);
  });

  it('every hiding place has a tell (crooked painting, drag marks, turned-up rug, or a clue marking it), and every tell hides something', () => {
    let secrets = 0;
    for (const room of rooms) {
      for (const o of room.objects) {
        const tell = !!o.tilt || !!o.scuff || !!o.markedBy?.length;
        expect(tell).toBe(!!o.secret?.length);
        if (o.secret?.length) secrets++;
      }
    }
    expect(secrets).toBeGreaterThan(20);
  });

  it('loose handles show up and open a socket lock', () => {
    let handles = 0;
    for (const room of rooms) {
      for (const o of room.objects) {
        for (const c of o.loose ?? []) {
          const item = room.items.find((i) => i.id === c.id);
          expect(item?.kind).toBe('handle');
          expect(room.locks.some((l) => l.kind === 'item' && l.itemId === c.id && l.fixture === 'socket')).toBe(true);
          handles++;
        }
      }
    }
    expect(handles).toBeGreaterThan(1);
  });

  it('never puts more than two of the same furniture in one area (bottle shelves and picture rows aside)', () => {
    for (const room of rooms) {
      for (const area of room.areas) {
        const counts = new Map<string, number>();
        for (const o of room.objects) if (o.areaId === area.id && o.kind !== 'exit-door' && o.kind !== 'wall-shelf' && o.kind !== 'painting') counts.set(o.kind, (counts.get(o.kind) ?? 0) + 1);
        for (const n of counts.values()) expect(n).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('fairness checks reject broken rooms (mutation tests)', () => {
  it('starts from fair rooms', () => {
    for (const r of rooms) expect(solve(r).fair).toBe(true);
  });

  it('rejects a picture puzzle whose paintings are hung in the wrong order', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'picture');
      if (lock?.scheme.type !== 'picture') continue;
      const s = lock.scheme;
      const row = room.objects.filter((o) => o.kind === 'painting' && o.areaId === s.areaId).sort((a, b) => a.slot - b.slot);
      const [a, b] = row;
      if (!a || !b) continue;
      [a.motif, b.motif] = [b.motif, a.motif];
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a picture puzzle with a second painting of the same motif', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const lock = codeLock(room, 'picture');
      if (lock?.scheme.type !== 'picture') continue;
      const twin = room.objects.find((o) => o.kind === 'painting' && o.motif && (lock.scheme as { motifs: string[] }).motifs.includes(o.motif));
      if (!twin) continue;
      room.objects.push({ ...twin, id: 'extra', slot: 9, surface: [], secret: undefined, tilt: undefined });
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

  it('rejects two keys that look the same', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const [ka, kb] = room.items.filter((i) => i.kind === 'key');
      if (!ka || !kb) continue;
      kb.name = ka.name;
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
  });

  it('rejects a crooked painting with nothing behind it', () => {
    let tested = 0;
    for (const r of rooms) {
      const room = clone(r);
      const plain = room.objects.find((o) => o.kind === 'painting' && !o.tilt && !o.secret);
      if (!plain) continue;
      plain.tilt = true;
      expect(solve(room).fair).toBe(false);
      tested++;
    }
    expect(tested).toBeGreaterThan(10);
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
