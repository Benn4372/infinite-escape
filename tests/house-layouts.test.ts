import { describe, expect, it } from 'vitest';
import { applyAction, initialState, isDark, lockSides, peekClues, PEEK_SLOTS } from '../src/core/play';
import { solve } from '../src/generator/solver';
import type { RoomState } from '../src/core/types';
import type { CodeLock, Room } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { cellsOf } from '../src/generator/layout';
import { deduceCode, lockFamily } from '../src/generator/solver';
import { COLORS } from '../src/core/markers';

const rooms: Room[] = Array.from({ length: 900 }, (_, i) => generateRoom(500 + i, 1 + (i % 40))).filter((r) => !r.fallback);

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
    expect(shapes.size).toBeGreaterThan(rooms.length * 0.2);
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
    // The arrow lock also takes the drawing in the steam (v17), so footprints come up a little less.
    expect(n).toBeGreaterThan(15);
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
      // With the lights on everywhere, in case the gear box is in the dark room.
      const lights = room.locks.filter((l) => l.guard.type === 'remote' && l.guard.areaId).map((l) => l.id);
      let rs = { ...initialState(room), currentArea: box.areaId, inventory: [...gears], openedLocks: lights };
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

  it('a torn photo, a house plan, a painting of a room or a portrait marks a hiding place that has no tell of its own', () => {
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

  it('a rug with a turned-up corner hides something, and there are no plain rugs', () => {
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
    expect(plain).toBe(0); // since v19 nothing is there only to be checked
  });

  it('never has two puzzles of the same kind in a room', () => {
    for (const room of rooms) {
      const kinds = room.locks.flatMap((l) => (l.kind === 'code' || l.fixture === 'gears' ? [lockFamily(l)] : []));
      expect(new Set(kinds).size).toBe(kinds.length);
      // Each kind of hiding place at most once: a turned-up rug, a photo, a plan, a painting of a room.
      expect(room.objects.filter((o) => o.kind === 'rug' && o.tilt).length).toBeLessThanOrEqual(1);
      const markers = room.objects.flatMap((o) => (o.markedBy?.length ? [room.clues.find((c) => c.id === o.markedBy?.[0])?.kind] : []));
      expect(new Set(markers).size).toBe(markers.length);
    }
  });
});

describe('the dumbwaiter', () => {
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

describe('one kind of lock, several kinds of clue; one clue, several locks', () => {
  const all = (room: Room): RoomState => ({ ...initialState(room), visitedAreas: room.areas.map((a) => a.id), knownClues: room.clues.map((c) => c.id) });
  const kindsOf = (fam: string) => {
    const seen = new Set<string>();
    for (const room of rooms) for (const l of room.locks) if (lockFamily(l) === fam && l.kind === 'code') seen.add(l.scheme.type === 'picture' ? (l.scheme.rings ? 'slides' : 'paintings') : l.scheme.type === 'clock' ? (room.objects.find((o) => o.id === (l.scheme as { clockId: string }).clockId)?.scene ? 'painting' : 'stopped') : l.scheme.type);
    return [...seen].sort();
  };

  it('each kind of lock is fed by more than one kind of clue', () => {
    expect(kindsOf('dials')).toEqual(['count', 'tiles']);
    // The drawing in the steam on a mirror can feed the picture wheels, the arrows or the number pad.
    expect(kindsOf('wheels')).toEqual(['mirror', 'paintings', 'slides']);
    expect(kindsOf('colorwheels')).toEqual(['shelf', 'slidecolor']);
    expect(kindsOf('clock')).toEqual(['painting', 'stopped']);
    expect(kindsOf('arrows')).toEqual(['mirror', 'route', 'trail']);
  });

  it('every new code can be worked out from its clues', () => {
    for (const room of rooms) for (const l of room.locks) if (l.kind === 'code') expect(deduceCode(room, all(room), l), `${l.scheme.type}`).toBe(l.code);
  });

  it('bottles are not always counted: some are read in a row, some mean nothing', () => {
    let counted = 0;
    let row = 0;
    let idle = 0;
    for (const room of rooms) {
      const count = room.locks.find((l) => l.kind === 'code' && l.scheme.type === 'count');
      const shelf = room.locks.find((l) => l.kind === 'code' && l.scheme.type === 'shelf');
      if (count) counted++;
      if (shelf) row++;
      const countArea = count?.kind === 'code' && count.scheme.type === 'count' ? count.scheme.areaId : null;
      const shelfId = shelf?.kind === 'code' && shelf.scheme.type === 'shelf' ? shelf.scheme.shelfId : null;
      if (room.props.some((p) => p.areaId !== countArea && p.holderId !== shelfId)) idle++;
      // A shelf read in a row is one bottle of each color; no other holder looks like that.
      if (shelf?.kind === 'code' && shelf.scheme.type === 'shelf') {
        const mine = room.props.filter((p) => p.holderId === shelfId).map((p) => COLORS.findIndex((c) => c.name === p.color)).join('');
        expect(mine).toBe(shelf.code);
      }
    }
    expect(counted).toBeGreaterThan(20);
    expect(row).toBeGreaterThan(20);
    expect(idle).toBeGreaterThan(20);
  });

  it('one clue can open two locks: shared slides, a painting with a time and a change, a plan with a route and an X', () => {
    let slides = 0;
    let painting = 0;
    let plan = 0;
    for (const room of rooms) {
      const types = room.locks.flatMap((l) => (l.kind === 'code' ? [l.scheme.type === 'picture' && l.scheme.rings ? 'slides' : l.scheme.type] : []));
      if (types.includes('slides') && types.includes('slidecolor')) slides++;
      const p = room.objects.find((o) => o.scene);
      if (p?.scene?.time && p.scene.moved?.length) painting++;
      const map = room.clues.find((c) => c.kind === 'map');
      if (map?.kind === 'map' && map.route && map.areaId) plan++;
    }
    // With far fewer locks a house (v18) it is a rare treat, not a rule.
    expect(slides + painting + plan).toBeGreaterThan(0);
  });
});

describe("the house's own systems", () => {
  const darkRooms = rooms.filter((r) => r.locks.some((l) => l.guard.type === 'remote' && l.guard.areaId));
  const valveRooms = rooms.filter((r) => r.locks.some((l) => l.kind === 'code' && l.scheme.type === 'valves'));

  it('turns up often, in both kinds', () => {
    expect(darkRooms.length / rooms.length).toBeGreaterThan(0.2);
    expect(valveRooms.length / rooms.length).toBeGreaterThan(0.4);
    const boxed = valveRooms.filter((r) => r.objects.some((o) => o.kind === 'valve-panel' && o.boxed)).length;
    expect(boxed).toBeGreaterThan(valveRooms.length * 0.25);
    expect(boxed).toBeLessThan(valveRooms.length * 0.75);
  });

  it('a dark side room shows nothing until a fuse is fitted in a fuse box somewhere else', () => {
    for (const room of darkRooms) {
      const lock = room.locks.find((l) => l.guard.type === 'remote' && l.guard.areaId);
      if (!lock || lock.guard.type !== 'remote' || !lock.guard.areaId || lock.kind !== 'item') throw new Error('no power lock');
      const darkId = lock.guard.areaId;
      const box = room.objects.find((o) => o.id === (lock.guard as { panelId: string }).panelId);
      expect(box?.kind).toBe('fuse-box');
      expect(box?.areaId).not.toBe(darkId);
      expect(lock.fixture).toBe('fuse');
      expect(room.items.find((i) => i.id === lock.itemId)?.kind).toBe('fuse');
      // A side room with one way in, never the start or the way out.
      expect(room.connectors.filter((c) => c.from === darkId || c.to === darkId)).toHaveLength(1);
      expect(darkId).not.toBe(room.startArea);
      expect(room.objects.find((o) => o.id === room.exitObjectId)?.areaId).not.toBe(darkId);

      // In the dark: she gets in, but cannot see or touch a thing.
      const thing = room.objects.find((o) => o.areaId === darkId && o.searchable);
      const s: RoomState = { ...initialState(room), currentArea: darkId };
      expect(isDark(room, s, darkId)).toBe(true);
      if (thing) expect(applyAction(room, s, { type: 'search', objectId: thing.id }).outcome).toBe('dark');
      // Lit, everything works again.
      const lit: RoomState = { ...s, openedLocks: [lock.id] };
      expect(isDark(room, lit, darkId)).toBe(false);
      if (thing) expect(applyAction(room, lit, { type: 'search', objectId: thing.id }).outcome).not.toBe('dark');
    }
  });

  it('valves drain a basin: turned in the order the water runs, along the pipe or on a drawing of it', () => {
    for (const room of valveRooms) {
      const lock = room.locks.find((l): l is CodeLock => l.kind === 'code' && l.scheme.type === 'valves');
      if (!lock || lock.scheme.type !== 'valves' || lock.guard.type !== 'remote') throw new Error('no valve lock');
      const g = lock.guard;
      const board = room.objects.find((o) => o.id === g.panelId);
      const basin = room.objects.find((o) => o.id === g.objectId);
      expect(board?.kind).toBe('valve-panel');
      expect(basin?.kind).toBe('basin');
      if (!board?.valves || !basin) throw new Error('missing pieces');
      // Never in reading order, so the pipe (or the drawing) has to be followed.
      const byX = [...board.valves].sort((a, b) => a.x - b.x).map((v) => v.color).join();
      expect(byX).not.toBe(board.valves.map((v) => v.color).join());
      expect(byX).not.toBe([...board.valves].reverse().map((v) => v.color).join());
      expect(lock.code).toBe(board.valves.map((v) => String(COLORS.findIndex((c) => c.name === v.color))).join(''));
      // A boxed-in board needs its drawing; an open one only needs looking at.
      const seen: RoomState = { ...initialState(room), visitedAreas: room.areas.map((a) => a.id) };
      if (board.boxed) {
        expect(lock.scheme.diagramId).toBeTruthy();
        expect(deduceCode(room, seen, lock)).toBeNull();
        expect(deduceCode(room, { ...seen, knownClues: [lock.scheme.diagramId as string] }, lock)).toBe(lock.code);
      } else {
        expect(deduceCode(room, seen, lock)).toBe(lock.code);
      }
      // The basin cannot be reached into; the valves drain it from where they are.
      const atBasin: RoomState = { ...initialState(room), currentArea: basin.areaId };
      expect(applyAction(room, atBasin, { type: 'open', objectId: basin.id }).outcome).toBe(isDark(room, atBasin, basin.areaId) ? 'dark' : 'locked');
      const atBoard: RoomState = { ...initialState(room), currentArea: board.areaId, openedLocks: room.locks.filter((l) => l.guard.type === 'remote' && l.guard.areaId).map((l) => l.id) };
      const res = applyAction(room, atBoard, { type: 'enter-code', lockId: lock.id, code: lock.code });
      expect(res.outcome).toBe('ok');
      expect(res.state.openedContainers).toContain(basin.id);
      expect(res.revealed.map((c) => c.id)).toEqual(basin.container?.contents.map((c) => c.id));
      // Only small things lie at the bottom.
      for (const c of basin.container?.contents ?? []) expect(['ladder', 'crowbar']).not.toContain(room.items.find((i) => i.id === c.id)?.kind);
    }
  });
});

describe('the number pad, the piano and the portraits', () => {
  const codes = (r: Room) => r.locks.filter((l): l is CodeLock => l.kind === 'code');

  it('a number pad is set from numbers under red scribbles, read through a red lens, or from the books that stick out', () => {
    let ink = 0;
    let volumes = 0;
    for (const room of rooms) {
      for (const lock of codes(room)) {
        const s = lock.scheme;
        if (s.type === 'ink') {
          ink++;
          const poster = room.objects.find((o) => o.container?.contents.some((c) => c.id === s.clueId));
          const lens = room.locks.find((l) => l.id === poster?.container?.lockId);
          expect(poster?.kind).toBe('poster');
          expect(lens?.kind === 'item' && lens.fixture === 'lens').toBe(true);
          // Only the writing is behind the lens: nothing to pick up.
          expect(poster?.container?.contents).toHaveLength(1);
          if (!poster || lens?.kind !== 'item') continue;
          // The lens shows the writing there and then.
          const lights = room.locks.filter((l) => l.guard.type === 'remote' && l.guard.areaId).map((l) => l.id);
          const at: RoomState = { ...initialState(room), currentArea: poster.areaId, inventory: [lens.itemId], openedLocks: lights };
          expect(deduceCode(room, at, lock)).toBeNull();
          const seen = applyAction(room, at, { type: 'use-item', lockId: lens.id, itemId: lens.itemId }).state;
          expect(deduceCode(room, seen, lock)).toBe(lock.code);
        }
        if (s.type === 'volumes') {
          volumes++;
          const row = room.objects.find((o) => o.id === s.rowId);
          expect(row?.books?.filter((b) => b.out)).toHaveLength(4);
          expect(new Set(row?.books?.map((b) => b.n)).size).toBe(row?.books?.length);
        }
      }
    }
    expect(ink).toBeGreaterThan(15);
    expect(volumes).toBeGreaterThan(15);
  });

  it('the piano wants its clean keys, in the order of the notes from low to high', () => {
    let n = 0;
    for (const room of rooms) {
      for (const lock of codes(room)) {
        const s = lock.scheme;
        if (s.type !== 'piano') continue;
        n++;
        const piano = room.objects.find((o) => o.id === s.pianoId);
        const sheet = room.clues.find((c) => c.id === s.sheetId);
        if (!piano?.clean || (sheet?.kind !== 'sheet' && sheet?.kind !== 'pins')) throw new Error('no piano');
        expect(lock.guard).toEqual({ type: 'container', objectId: piano.id });
        expect(new Set(lock.code.split('')).size).toBe(piano.clean.length);
        for (const d of lock.code) expect(piano.clean).toContain(parseInt(d, 36));
        expect(Math.max(...piano.clean)).toBeLessThan(12);
        // A tune, never a plain run up or down the keys.
        const sorted = [...piano.clean].sort((a, b) => a - b).map((k) => k.toString(36)).join('');
        expect(lock.code).not.toBe(sorted);
        expect(lock.code).not.toBe([...sorted].reverse().join(''));
        // Neither the keys nor the sheet alone is enough.
        const seen: RoomState = { ...initialState(room), visitedAreas: room.areas.map((a) => a.id) };
        expect(deduceCode(room, seen, lock)).toBeNull();
        expect(deduceCode(room, { ...seen, knownClues: [sheet.id] }, lock)).toBe(lock.code);
      }
    }
    expect(n).toBeGreaterThan(15);
  });

  it('portraits only decorate: none looks aside or marks anything', () => {
    for (const room of rooms) {
      for (const p of room.objects.filter((o) => o.kind === 'portrait')) {
        expect(p.gaze).toBeFalsy();
        expect(room.objects.some((o) => o.markedBy?.some((id) => p.surface.includes(id)))).toBe(false);
      }
    }
    expect(rooms.filter((r) => r.objects.some((o) => o.kind === 'portrait')).length).toBeGreaterThan(30);
  });
});

describe('the keyholes', () => {
  const big = Array.from({ length: 300 }, (_, i) => generateRoom(900 + i, 1 + (i % 30))).filter((r) => !r.fallback);

  it('a stopped clock can be read through the keyhole of a locked door, and only from the middle of the far wall', () => {
    let peeked = 0;
    for (const room of big) {
      const walk = solve(room).walkthrough;
      for (const a of walk) if (a.type === 'peek') peeked++;
      for (const l of room.locks) {
        if (l.kind !== 'code' || l.scheme.type !== 'clock') continue;
        const clock = room.objects.find((o) => o.id === (l.scheme as { clockId: string }).clockId);
        if (!clock || clock.scene) continue;
        const seen = peekClues(room, clock.areaId);
        expect(seen.length > 0).toBe(PEEK_SLOTS.includes(clock.slot));
      }
    }
    expect(peeked).toBeGreaterThan(8);
  });
});

describe('set pieces: hold this, click that', () => {
  const codes = (room: Room) => room.locks.filter((l): l is CodeLock => l.kind === 'code');
  const big = Array.from({ length: 300 }, (_, i) => generateRoom(1300 + i, 1 + (i % 30))).filter((r) => !r.fallback);
  const lit = (room: Room) => room.locks.filter((x) => x.guard.type === 'remote' && x.guard.areaId).map((x) => x.id);

  it('every use is needed, and the solver gets out', () => {
    let uses = 0;
    for (const room of big) {
      uses += room.uses?.length ?? 0;
      const rep = solve(room);
      expect(rep.problems.filter((p) => p.startsWith('use '))).toEqual([]);
      expect(rep.solved).toBe(true);
    }
    expect(uses).toBeGreaterThan(200);
  });

  it('one kettle of water serves the vase, the stove and the fire', () => {
    let both = 0;
    for (const room of big) {
      const full = room.items.filter((i) => i.kind === 'kettle-full');
      expect(full.length).toBeLessThanOrEqual(1);
      const f = full[0];
      if (!f) continue;
      const targets = (room.uses ?? []).filter((u) => u.item === f.id).map((u) => room.objects.find((o) => o.id === u.target)?.kind);
      for (const t of targets) expect(['urn', 'cookstove', 'fireplace']).toContain(t);
      if (new Set(targets).size > 1) both++;
      // The water comes from the one sink, filled from the empty kettle.
      const fill = (room.uses ?? []).find((u) => u.gives?.includes(f.id));
      expect(room.objects.find((o) => o.id === fill?.target)?.kind).toBe('sink');
    }
    expect(both).toBeGreaterThan(10);
  });

  it('a thing knocked down the chimney lands in a fireplace on a lower floor, right below', () => {
    let n = 0;
    for (const room of big) {
      for (const c of room.objects.filter((o) => o.kind === 'chimney')) {
        n++;
        const fire = room.objects.find((o) => o.id === c.fallsTo);
        const up = room.areas.find((a) => a.id === c.areaId);
        const down = room.areas.find((a) => a.id === fire?.areaId);
        expect(fire?.kind).toBe('fireplace');
        expect(down?.column).toBe(up?.column);
        expect((down?.floor ?? 0) < (up?.floor ?? 0)).toBe(true);
        const knock = (room.uses ?? []).find((u) => u.target === c.id);
        expect(room.items.find((i) => i.id === knock?.item)?.kind).toBe('broom');
        const lands = (room.reactions ?? []).find((r) => r.at === fire?.id);
        expect(lands?.needs).toContain(knock?.sets?.[0]);
        expect(lands?.reveals).toEqual(fire?.held);
      }
    }
    expect(n).toBeGreaterThan(30);
  });

  it('the drawing in the steam feeds the picture wheels, the arrow lock or the number pad, and only shows once the kettle boils', () => {
    const faces = new Set<string>();
    for (const room of big) {
      for (const l of codes(room)) {
        // (The lamp throws a drawing too: tests/set-pieces.test.ts.)
        if (l.scheme.type !== 'mirror' || (room.reactions ?? []).some((r) => r.shows?.includes((l.scheme as { clueId: string }).clueId))) continue;
        faces.add(l.scheme.face);
        const boil = (room.uses ?? []).find((u) => u.shows?.includes((l.scheme as { clueId: string }).clueId));
        expect(boil?.needs?.length).toBe(1);
        const seen = { ...initialState(room), visitedAreas: room.areas.map((a) => a.id), openedLocks: lit(room) };
        expect(deduceCode(room, seen, l)).toBeNull();
        expect(deduceCode(room, { ...seen, knownClues: boil?.shows ?? [] }, l)).toBe(l.code);
      }
    }
    expect([...faces].sort()).toEqual(['arrows', 'keypad', 'wheels']);
  });
});
