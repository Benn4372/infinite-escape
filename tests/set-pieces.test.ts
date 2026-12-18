import { describe, expect, it } from 'vitest';
import { applyAction, initialState, type PlayAction } from '../src/core/play';
import type { Room, RoomState, Use } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { solve } from '../src/generator/solver';

const rooms: Room[] = Array.from({ length: 320 }, (_, i) => generateRoom(2100 + i, 1 + (i % 35)));
const at = (room: Room, id?: string) => room.objects.find((o) => o.id === id);
const kind = (room: Room, id?: string) => room.items.find((i) => i.id === id)?.kind;
/** Standing in a lit room with these in her bag. */
const ready = (room: Room, areaId: string, inventory: string[]): RoomState => ({ ...initialState(room), currentArea: areaId, inventory, openedLocks: room.locks.map((l) => l.id) });
const use = (u: Use): PlayAction => (u.with ? { type: 'combine', a: u.item as string, b: u.with } : { type: 'use-on', itemId: u.item, objectId: u.target as string });

describe('houses built around a few long puzzles', () => {
  it('have far fewer locks and drawers, and several things to work out by hand', () => {
    const mean = (f: (r: Room) => number) => rooms.reduce((n, r) => n + f(r), 0) / rooms.length;
    expect(rooms.filter((r) => r.fallback)).toHaveLength(0);
    expect(mean((r) => r.locks.length)).toBeLessThan(8);
    expect(mean((r) => r.objects.filter((o) => o.searchable).length)).toBeLessThan(13);
    expect(mean((r) => r.uses?.length ?? 0)).toBeGreaterThan(8);
  });

  it('do not all use the same pieces', () => {
    const recipe = (r: Room) => ['urn', 'fireplace', 'drain', 'chandelier', 'mirror', 'lamp'].filter((k) => r.objects.some((o) => o.kind === k)).join();
    expect(new Set(rooms.map(recipe)).size).toBeGreaterThan(8);
  });

  it('every use and everything that follows from one is needed', () => {
    for (const r of rooms) expect(solve(r).problems).toEqual([]);
  });
});

describe('the pieces', () => {
  it('matches and oil serve whatever needs them, and leave her bag only when nothing more does', () => {
    let shared = 0;
    for (const room of rooms) {
      for (const k of ['matches', 'oil'] as const) {
        const items = room.items.filter((i) => i.kind === k);
        expect(items.length).toBeLessThanOrEqual(1);
        if (!items.length) continue;
        const mine = (room.uses ?? []).filter((u) => u.item === items[0]?.id);
        if (mine.length < 2) continue;
        shared++;
        let st = initialState(room);
        for (const a of solve(room).walkthrough) {
          st = applyAction(room, st, a).state;
          const left = mine.filter((u) => !st.usesDone?.includes(u.id)).length;
          if (left < mine.length) expect(st.inventory.includes(items[0]?.id as string)).toBe(left > 0);
        }
      }
    }
    expect(shared).toBeGreaterThan(20);
  });

  it('the lamp shows its drawing once it is filled, lit, shaded and the curtains drawn, whatever order she does it in', () => {
    let n = 0;
    for (const room of rooms) {
      const shadow = (room.reactions ?? []).find((r) => r.shows?.length && at(room, r.at)?.kind === 'lamp');
      if (!shadow) continue;
      n++;
      const lamp = at(room, shadow.at);
      const steps = (room.uses ?? []).filter((u) => u.target === lamp?.id || u.sets?.includes(`dark:${lamp?.areaId}`));
      expect(steps).toHaveLength(4);
      const fill = steps.find((u) => kind(room, u.item) === 'oil') as Use;
      const light = steps.find((u) => kind(room, u.item) === 'matches') as Use;
      const hood = steps.find((u) => kind(room, u.item) === 'shade') as Use;
      const draw = steps.find((u) => !u.item) as Use;
      const bag = steps.flatMap((u) => (u.item ? [u.item] : []));
      // A dry wick will not light.
      expect(applyAction(room, ready(room, lamp?.areaId as string, bag), use(light)).outcome).toBe('locked');
      for (const order of [[fill, light, hood, draw], [draw, hood, fill, light], [hood, fill, draw, light], [fill, draw, light, hood]]) {
        let st = ready(room, lamp?.areaId as string, bag);
        order.forEach((u, i) => {
          const res = applyAction(room, st, use(u));
          expect(res.outcome).toBe('ok');
          st = res.state;
          expect(st.knownClues.includes(shadow.shows?.[0] as string)).toBe(i === 3);
        });
      }
    }
    expect(n).toBeGreaterThan(40);
  });

  it('the cord comes off the curtain, goes on the magnet either way round, and fishes a thing out of the drain', () => {
    let n = 0;
    for (const room of rooms) {
      const drain = room.objects.find((o) => o.kind === 'drain');
      if (!drain) continue;
      n++;
      const pull = (room.uses ?? []).find((u) => u.gives?.some((g) => kind(room, g) === 'cord')) as Use;
      const tie = (room.uses ?? []).find((u) => u.with && kind(room, u.with) === 'cord') as Use;
      const fish = (room.uses ?? []).find((u) => u.target === drain.id) as Use;
      let st = applyAction(room, ready(room, at(room, pull.target)?.areaId as string, [tie.item as string]), use(pull)).state;
      for (const [a, b] of [[tie.item, tie.with], [tie.with, tie.item]] as [string, string][]) expect(applyAction(room, st, { type: 'combine', a, b }).outcome).toBe('ok');
      st = { ...applyAction(room, st, use(tie)).state, currentArea: drain.areaId };
      expect(st.inventory.map((i) => kind(room, i))).toEqual(['line']);
      const res = applyAction(room, st, use(fish));
      expect(res.revealed).toEqual(drain.held);
    }
    expect(n).toBeGreaterThan(40);
  });

  it('a thing that falls into a burning fireplace can only be taken once the fire is out, in either order', () => {
    let burning = 0;
    for (const room of rooms) {
      const fire = room.objects.find((o) => o.kind === 'fireplace');
      const douse = (room.uses ?? []).find((u) => u.target === fire?.id);
      const chimney = room.objects.find((o) => o.kind === 'chimney');
      const knock = (room.uses ?? []).find((u) => u.target === chimney?.id);
      if (!fire || !douse || !chimney || !knock) continue;
      burning++;
      const up = chimney.areaId;
      for (const order of [[knock, douse], [douse, knock]]) {
        let st = ready(room, up, [knock.item as string, douse.item as string]);
        order.forEach((u, i) => {
          const res = applyAction(room, { ...st, currentArea: u === knock ? up : fire.areaId }, use(u));
          expect(res.revealed).toEqual(i === 1 ? fire.held : []);
          st = res.state;
        });
      }
    }
    expect(burning).toBeGreaterThan(12);
  });

  it('the winch lets down the chandelier of the room right below, once it is oiled', () => {
    let n = 0;
    for (const room of rooms) {
      const light = room.objects.find((o) => o.kind === 'chandelier');
      const winch = room.objects.find((o) => o.kind === 'winch');
      if (!light || !winch) continue;
      n++;
      const [over, under] = [winch, light].map((o) => room.areas.find((a) => a.id === o.areaId));
      expect([over?.column, over?.floor]).toEqual([under?.column, (under?.floor ?? 0) + 1]);
      const [oil, wind] = (room.uses ?? []).filter((u) => u.target === winch.id) as [Use, Use];
      const st = ready(room, winch.areaId, [oil.item as string]);
      expect(applyAction(room, st, use(wind)).outcome).toBe('locked');
      expect(applyAction(room, applyAction(room, st, use(oil)).state, use(wind)).revealed).toEqual(light.held);
    }
    expect(n).toBeGreaterThan(40);
  });
});
