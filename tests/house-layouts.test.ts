import { describe, expect, it } from 'vitest';
import { applyAction, initialState, lockSides } from '../src/core/play';
import type { CodeLock, Room } from '../src/core/types';
import { generateRoom, THEMES } from '../src/generator/generate';
import { cellsOf } from '../src/generator/layout';

const rooms: Room[] = Array.from({ length: 150 }, (_, i) => generateRoom(500 + i, 1 + (i % 40))).filter((r) => !r.fallback);

describe('houses across floors', () => {
  it('joins areas side by side with doors and above and below with hatches', () => {
    let hatches = 0;
    let multiFloor = 0;
    for (const room of rooms) {
      if (new Set(room.areas.map((a) => a.floor)).size > 1) multiFloor++;
      for (const c of room.connectors) {
        const a = room.areas.find((x) => x.id === c.from);
        const b = room.areas.find((x) => x.id === c.to);
        if (!a || !b) throw new Error('connector to nowhere');
        if (c.kind === 'walkway') {
          expect(a.floor).toBe(b.floor);
          expect(b.column - a.column).toBe(1);
        } else {
          hatches++;
          expect(a.column).toBe(b.column);
          expect(a.floor - b.floor).toBe(1);
          // Nothing stands where the hatch opens, in either room.
          for (const o of room.objects.filter((x) => x.areaId === a.id || x.areaId === b.id)) {
            expect(cellsOf(o.kind, o.slot).some((cell) => cell.startsWith(`${c.slot}:`))).toBe(false);
          }
        }
      }
      expect(room.areas.every((a) => a.floor >= -1 && a.floor <= 2)).toBe(true);
    }
    expect(hatches).toBeGreaterThan(100);
    expect(multiFloor / rooms.length).toBeGreaterThan(0.8);
  });

  it('makes houses of different shapes, some with loops', () => {
    const shapes = new Set(rooms.map((r) => r.areas.map((a) => `${a.column},${a.floor}`).sort().join(' ')));
    expect(shapes.size).toBeGreaterThan(rooms.length * 0.6);
    expect(rooms.filter((r) => r.connectors.length >= r.areas.length).length).toBeGreaterThan(10);
  });

  it('puts the front door where nothing else stands: the far right of a room with no door on its right', () => {
    for (const room of rooms) {
      const door = room.objects.find((o) => o.id === room.exitObjectId);
      expect(door?.slot).toBe(6);
      expect(room.connectors.some((c) => c.kind === 'walkway' && c.from === door?.areaId)).toBe(false);
    }
  });

  it('a trapdoor is padlocked from above; a hatch in the ceiling needs the one ladder, from below', () => {
    let ladders = 0;
    for (const room of rooms) {
      expect(room.items.filter((i) => i.kind === 'ladder').length).toBeLessThanOrEqual(1);
      for (const c of room.connectors.filter((x) => x.kind === 'hatch' && x.lockId)) {
        const lock = room.locks.find((l) => l.id === c.lockId);
        if (lock?.kind !== 'item') throw new Error('hatch with a puzzle lock');
        if (lock.fixture === 'ladder') {
          ladders++;
          expect(lockSides(room, lock)).toEqual([c.to]);
        } else {
          expect(lock.fixture).toBe('padlock');
          expect(lockSides(room, lock)).toEqual([c.from]);
        }
      }
    }
    expect(ladders).toBeGreaterThan(10);
  });
});

describe('puzzles that use the house', () => {
  it('footprints turn at every step, and the arrow lock wants the same route', () => {
    let n = 0;
    for (const room of rooms) {
      const lock = room.locks.find((l): l is CodeLock => l.kind === 'code' && l.scheme.type === 'trail');
      if (!lock || lock.scheme.type !== 'trail') continue;
      const s = lock.scheme;
      const prints = room.objects.filter((o) => o.kind === 'footprints');
      expect(prints).toHaveLength(1);
      expect(prints[0]?.id).toBe(s.objectId);
      const t = prints[0]?.trail ?? [];
      expect(t.join('')).toBe(lock.code);
      for (let i = 1; i < t.length; i++) expect(['U', 'D'].includes(t[i] as string)).toBe(!['U', 'D'].includes(t[i - 1] as string));
      n++;
    }
    expect(n).toBeGreaterThan(50);
  });

  it('a gear box opens only when every gear is on its peg', () => {
    let n = 0;
    for (const room of rooms) {
      const lock = room.locks.find((l) => l.kind === 'item' && l.fixture === 'gears');
      if (lock?.kind !== 'item' || lock.guard.type !== 'container') continue;
      const gears = lock.itemIds ?? [];
      expect(gears.length).toBeGreaterThanOrEqual(2);
      const box = room.objects.find((o) => o.id === (lock.guard as { objectId: string }).objectId);
      if (!box) throw new Error('no gear box');
      let rs = { ...initialState(room), currentArea: box.areaId, inventory: [...gears] };
      gears.forEach((id, i) => {
        rs = applyAction(room, rs, { type: 'use-item', lockId: lock.id, itemId: id }).state;
        expect(rs.openedLocks.includes(lock.id)).toBe(i === gears.length - 1);
      });
      // The gears are found in different places.
      const holders = gears.map((id) => room.objects.find((o) => [...o.hidden.map((h) => h.content), ...(o.container?.contents ?? []), ...(o.secret ?? []), ...(o.loose ?? [])].some((c) => c.id === id))?.id);
      expect(new Set(holders).size).toBe(gears.length);
      n++;
    }
    expect(n).toBeGreaterThan(10);
  });

  it('a torn photo, a house plan or a painting of a room marks a hiding place that has no tell of its own', () => {
    const seen = new Set<string>();
    for (const room of rooms) {
      for (const o of room.objects.filter((x) => x.markedBy?.length)) {
        expect(o.tilt || o.scuff).toBeFalsy();
        expect(o.secret?.length).toBeGreaterThan(0);
        const clues = (o.markedBy ?? []).map((id) => room.clues.find((c) => c.id === id));
        const first = clues[0];
        if (first?.kind === 'photo') {
          expect(clues).toHaveLength(3);
          for (const c of clues) expect(c?.kind === 'photo' && c.markId === o.id && c.areaId === o.areaId).toBe(true);
          seen.add('photo');
        } else if (first?.kind === 'map') {
          expect(o.kind).toBe('floorboard');
          expect(first.areaId).toBe(o.areaId);
          expect(first.slot).toBe(o.slot);
          seen.add('map');
        } else if (first?.kind === 'scene') {
          const painting = room.objects.find((p) => p.surface.includes(first.id));
          expect(painting?.scene?.areaId).toBe(o.areaId);
          expect(painting?.scene?.moved).toEqual([o.id]);
          seen.add('scene');
        } else throw new Error('unknown marker');
      }
    }
    expect([...seen].sort()).toEqual(['map', 'photo', 'scene']);
  });

  it('a rug with a turned-up corner hides something; plain rugs hide nothing', () => {
    let tells = 0;
    let plain = 0;
    for (const room of rooms) {
      for (const o of room.objects.filter((x) => x.kind === 'rug')) {
        expect(!!o.tilt).toBe(!!o.secret?.length);
        if (o.tilt) tells++;
        else plain++;
      }
    }
    expect(tells).toBeGreaterThan(20);
    expect(plain).toBeGreaterThan(20);
  });

  it('never has two puzzles of the same kind in a room', () => {
    for (const room of rooms) {
      const kinds = room.locks.flatMap((l) => (l.kind === 'code' ? [l.scheme.type] : l.fixture === 'gears' ? ['gears'] : []));
      expect(new Set(kinds).size).toBe(kinds.length);
      // Each kind of hiding place at most once: a turned-up rug, a photo, a plan, a painting of a room.
      expect(room.objects.filter((o) => o.kind === 'rug' && o.tilt).length).toBeLessThanOrEqual(1);
      const markers = room.objects.flatMap((o) => (o.markedBy?.length ? [room.clues.find((c) => c.id === o.markedBy?.[0])?.kind] : []));
      expect(new Set(markers).size).toBe(markers.length);
    }
  });
});

describe('whose house it is', () => {
  it('every house has a name, and both of its theme\'s puzzles are in it', () => {
    const titles = new Set<string>();
    for (const room of rooms) {
      const theme = THEMES.find((t) => t.title === room.title);
      if (!theme) throw new Error(`no theme: ${room.title}`);
      titles.add(theme.title);
      for (const m of theme.signature) expect(room.mechanics, `${theme.title} has ${m}`).toContain(m);
      // The owner's own room is on the ground floor.
      expect(room.areas.some((a) => a.name === theme.room && a.floor === 0)).toBe(true);
    }
    expect(titles.size).toBe(THEMES.length);
  });

  it('a dumbwaiter holds a key, wound up by a missing handle, with its shaft right below', () => {
    let n = 0;
    for (const room of rooms) {
      const lift = room.objects.find((o) => o.kind === 'dumbwaiter' && o.container);
      if (!lift) continue;
      const shaft = room.objects.find((o) => o.shaftOf === lift.id);
      const up = room.areas.find((a) => a.id === lift.areaId);
      const down = room.areas.find((a) => a.id === shaft?.areaId);
      expect(down?.column).toBe(up?.column);
      expect(down?.floor).toBe((up?.floor ?? 0) - 1);
      expect(shaft?.slot).toBe(lift.slot);
      const inside = lift.container?.contents ?? [];
      expect(inside).toHaveLength(1);
      expect(room.items.find((i) => i.id === inside[0]?.id)?.kind).toBe('key');
      const lock = room.locks.find((l) => l.id === lift.container?.lockId);
      expect(lock?.kind === 'item' && lock.fixture).toBe('socket');
      expect(room.items.find((i) => lock?.kind === 'item' && i.id === lock.itemId)?.kind).toBe('handle');
      n++;
    }
    expect(n).toBeGreaterThan(20);
  });
});
