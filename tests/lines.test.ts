import { describe, expect, it } from 'vitest';
import { applyAction, initialState, isGone, keyholeBlocked, type PlayAction } from '../src/core/play';
import { nearPair } from '../src/core/state';
import type { CodeLock, ItemDef, Room, RoomState, Use } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { deduceCode } from '../src/generator/solver';

const rooms: Room[] = Array.from({ length: 400 }, (_, i) => generateRoom(8100 + i, 1 + (i % 30)));
const uses = (r: Room) => r.uses ?? [];
const kind = (r: Room, id?: string) => r.items.find((i) => i.id === id)?.kind;
const of = (r: Room, k: ItemDef['kind']) => r.items.find((i) => i.kind === k)?.id as string;
const object = (r: Room, k: string) => r.objects.find((o) => o.kind === k);
const having = (k: string) => rooms.filter((r) => object(r, k));
const withItem = (k: ItemDef['kind']) => rooms.filter((r) => r.items.some((i) => i.kind === k));
/** Standing somewhere with these in her bag, every lamp lit and no lock opened. */
const standing = (r: Room, area: string, bag: string[], flags: string[] = []): RoomState => ({ ...initialState(r), currentArea: area, inventory: bag, flags, openedLocks: r.locks.filter((l) => l.guard.type === 'remote' && l.guard.areaId).map((l) => l.id) });
const act = (u: Use): PlayAction => (u.with ? { type: 'combine', a: u.item as string, b: u.with } : { type: 'use-on', itemId: u.item, objectId: (u.target ?? u.door) as string });
const using = (r: Room, k: ItemDef['kind']) => uses(r).find((u) => kind(r, u.item) === k) as Use;

/** Does each step in turn; every one has to work. */
function run(r: Room, st: RoomState, steps: Use[]): RoomState {
  for (const u of steps) {
    const area = u.target ? r.objects.find((o) => o.id === u.target)?.areaId : st.currentArea;
    const res = applyAction(r, { ...st, currentArea: area ?? st.currentArea }, act(u));
    expect(res.outcome, u.says).toBe('ok');
    st = res.state;
  }
  return st;
}

describe('a house is made of whole lines, and the next one of others', () => {
  const lines = (r: { mechanics: string[] }) => new Set(r.mechanics.filter((m) => /^(steam|shadow|letter|night)-code$|^(piano-code|pipe-plan)$|^(urn|chimney|drain|chandelier|cast|bucket|canvas|poke|mouse)-spot$/.test(m)));

  it('has five or so, and shares few with the house before it', () => {
    let shared = 0;
    let all = 0;
    for (let runSeed = 1; runSeed <= 30; runSeed++) {
      let recent: { mechanics: string[] }[] = [];
      let before: Set<string> | null = null;
      for (let n = 1; n <= 5; n++) {
        const room = generateRoom(runSeed * 977, n, recent);
        recent = [...recent, { mechanics: room.mechanics }].slice(-3);
        const now = lines(room);
        expect(now.size).toBeGreaterThanOrEqual(4);
        if (before) {
          shared += [...now].filter((x) => before?.has(x)).length;
          all += now.size;
        }
        before = now;
      }
    }
    expect(shared / all).toBeLessThan(0.3);
  });

  it('every line turns up, and none is in every house', () => {
    const count = new Map<string, number>();
    for (const r of rooms) for (const l of lines(r)) count.set(l, (count.get(l) ?? 0) + 1);
    expect(count.size).toBe(15);
    for (const [l, n] of count) {
      expect(n / rooms.length, l).toBeGreaterThan(0.05);
      expect(n / rooms.length, l).toBeLessThan(0.75);
    }
  });
});

describe('the lines', () => {
  it('a key is cast from a spoon: ladle, stove, soap and cold water, and not in any other order', () => {
    const some = withItem('soap');
    expect(some.length).toBeGreaterThan(20);
    for (const r of some) {
      const [drop, melt, fill, cool] = [using(r, 'ladle'), using(r, 'ladle-spoon'), using(r, 'molten'), using(r, 'mould')];
      const stove = object(r, 'cookstove');
      const st = standing(r, stove?.areaId as string, [of(r, 'ladle'), of(r, 'spoon'), of(r, 'soap')]);
      const loaded = run(r, st, [drop]);
      // A cold stove melts nothing.
      expect(applyAction(r, loaded, act(melt)).outcome).toBe('locked');
      const end = run(r, { ...loaded, flags: [`lit:${stove?.id}`, `running:${object(r, 'sink')?.id}`] }, [melt, fill, cool]);
      expect(end.inventory.map((i) => kind(r, i))).toEqual(['key']);
      expect(r.items.find((i) => i.id === end.inventory[0])?.name).toBe('rough pewter key');
    }
  });

  it('the mouse fetches a key she can see through the keyhole and cannot reach', () => {
    const some = having('mousehole');
    expect(some.length).toBeGreaterThan(20);
    for (const r of some) {
      const hole = object(r, 'mousehole');
      const lies = object(r, 'floorkey');
      const [wind, stick, send] = [using(r, 'mouse'), using(r, 'mouse-wound'), using(r, 'mouse-magnet')];
      const key = send.gives?.[0];
      const lock = r.locks.find((l) => l.kind === 'item' && l.itemId === key);
      const door = lock?.guard.type === 'connector' ? r.connectors.find((c) => c.id === (lock.guard as { connectorId: string }).connectorId) : undefined;
      // It is the key to the very door it lies behind.
      expect([door?.from, door?.to].sort()).toEqual([hole?.areaId, lies?.areaId].sort());
      expect([2, 3, 4]).toContain(lies?.slot);
      const bag = [of(r, 'mouse'), of(r, 'winder'), of(r, 'magnet')];
      expect(nearPair(r, bag[0] as string, bag[2] as string)).toContain('wound');
      const end = run(r, standing(r, hole?.areaId as string, bag), [wind, stick, send]);
      expect(end.inventory).toEqual([key]);
      if (lies) expect(isGone(end, lies)).toBe(true);
    }
  });

  it('a key in the far side of a keyhole blocks the view, and must fall on the newspaper', () => {
    const some = withItem('newspaper');
    expect(some.length).toBeGreaterThan(20);
    for (const r of some) {
      const [slide, push] = [using(r, 'newspaper'), using(r, 'needle')];
      const door = r.connectors.find((c) => c.id === slide.door);
      const near = [door?.from, door?.to].find((a) => applyAction(r, standing(r, a as string, [of(r, 'newspaper')]), act(slide)).outcome === 'ok') as string;
      const st = standing(r, near, [of(r, 'newspaper'), of(r, 'needle')]);
      expect(keyholeBlocked(r, st, door?.id as string)).toBe(true);
      expect(applyAction(r, st, { type: 'peek', connectorId: door?.id as string }).outcome).toBe('locked');
      expect(applyAction(r, st, act(push)).outcome).toBe('locked');
      const end = run(r, st, [slide, push]);
      expect(end.inventory).toEqual(push.gives);
      expect(keyholeBlocked(r, end, door?.id as string)).toBe(false);
    }
  });

  it('night falls on the whole house once the tall clock is mended and set, and only then are there stars', () => {
    const some = having('tallclock');
    expect(some.length).toBeGreaterThan(50);
    for (const r of some) {
      const clock = object(r, 'tallclock');
      const scope = object(r, 'telescope');
      const moon = r.locks.find((l): l is CodeLock => l.kind === 'code' && l.scheme.type === 'moon') as CodeLock;
      const look = uses(r).find((u) => u.target === scope?.id && !u.item) as Use;
      const st = standing(r, clock?.areaId as string, [of(r, 'pendulum'), of(r, 'eyepiece')]);
      const set: PlayAction = { type: 'enter-code', lockId: moon.id, code: moon.code };
      expect(deduceCode(r, st, moon)).toBeNull();
      expect(applyAction(r, st, set).outcome).toBe('locked');
      const ready = run(r, st, [using(r, 'pendulum'), using(r, 'eyepiece')]);
      expect(applyAction(r, { ...ready, currentArea: scope?.areaId as string }, act(look)).outcome).toBe('locked');
      const night = applyAction(r, { ...ready, currentArea: clock?.areaId as string }, set);
      expect(night.state.flags).toContain('night');
      expect(run(r, night.state, [look]).knownClues).toEqual(expect.arrayContaining(look.shows as string[]));
      // Dark enough for the lamp's shadow as well, with the curtains open.
      const lamp = object(r, 'lamp');
      if (lamp) expect(night.state.flags).toContain(`dark:${lamp.areaId}`);
    }
  });

  it('the letter opens only in steam, and the page inside is blank until it is warmed', () => {
    const some = withItem('letter');
    expect(some.length).toBeGreaterThan(50);
    for (const r of some) {
      const stove = object(r, 'cookstove');
      const [open, warm] = [using(r, 'letter'), using(r, 'letter-blank')];
      const st = standing(r, stove?.areaId as string, [of(r, 'letter')], [`lit:${stove?.id}`]);
      expect(applyAction(r, st, act(open)).outcome).toBe('locked');
      const page = run(r, { ...st, flags: [...(st.flags ?? []), `boil:${stove?.id}`] }, [open]);
      expect(page.knownClues).not.toContain(warm.gets?.[0]);
      const end = run(r, page, [warm]);
      // She keeps the page, to look at again.
      expect(end.pickedUp).toEqual(expect.arrayContaining(warm.gets as string[]));
    }
  });

  it('the painting wants paints, a brush, and the colors of the stained glass in another room, two of them mixed', () => {
    const some = having('easel');
    expect(some.length).toBeGreaterThan(50);
    for (const r of some) {
      const easel = object(r, 'easel');
      const glass = object(r, 'stainedglass');
      expect(glass?.areaId).not.toBe(easel?.areaId);
      const lock = r.locks.find((l): l is CodeLock => l.kind === 'code' && l.scheme.type === 'canvas') as CodeLock;
      const study = r.clues.find((c) => c.id === glass?.surface[0]);
      if (study?.kind !== 'study') throw new Error('no study');
      expect(new Set(study.colors).size).toBe(4);
      expect(study.colors.filter((c) => ['orange', 'green', 'purple'].includes(c)).length).toBeGreaterThanOrEqual(2);
      const st = standing(r, easel?.areaId as string, [of(r, 'paintbox'), of(r, 'brush')]);
      const paint: PlayAction = { type: 'enter-code', lockId: lock.id, code: lock.code };
      expect(applyAction(r, st, paint).outcome).toBe('locked');
      const done = applyAction(r, run(r, st, [using(r, 'brush'), using(r, 'paintbox')]), paint);
      expect(done.revealed).toEqual(easel?.container?.contents);
    }
  });

  it('the shutter goes up for a mended bucket full of water', () => {
    const some = having('shutter');
    expect(some.length).toBeGreaterThan(40);
    for (const r of some) {
      const shutter = object(r, 'shutter');
      const pour = uses(r).find((u) => u.target === shutter?.id && kind(r, u.item) === 'kettle-full') as Use;
      const st = standing(r, shutter?.areaId as string, [of(r, 'bucket'), of(r, 'candle'), of(r, 'kettle-full')]);
      expect(applyAction(r, st, act(pour)).outcome).toBe('locked');
      // The leaky bucket will not do.
      expect(applyAction(r, st, { type: 'use-on', itemId: of(r, 'bucket'), objectId: shutter?.id as string }).outcome).toBe('wrong');
      const end = run(r, st, [using(r, 'bucket'), using(r, 'bucket-sound'), pour]);
      expect(end.revealed).toEqual(expect.arrayContaining((shutter?.held ?? []).map((c) => c.id)));
    }
  });
});
