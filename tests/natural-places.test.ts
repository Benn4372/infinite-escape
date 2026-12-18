import { describe, expect, it } from 'vitest';
import { applyAction, holderOf, initialState, isGone } from '../src/core/play';
import type { ItemDef, Room } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { solve } from '../src/generator/solver';

const rooms: Room[] = Array.from({ length: 300 }, (_, i) => generateRoom(6100 + i, 1 + (i % 30)));
const places = (kind: ItemDef['kind']) => rooms.flatMap((r) => r.items.filter((i) => i.kind === kind).flatMap((i) => holderOf(r, i.id) ?? []));

describe('things are where they would be kept', () => {
  it('a broom leans on the wall, a ladder lies on the floor, and the kettle is mostly on the stove', () => {
    const [brooms, ladders, kettles] = [places('broom'), places('ladder'), places('kettle')];
    expect(brooms.length).toBeGreaterThan(20);
    expect(ladders.length).toBeGreaterThan(50);
    expect(new Set(brooms.map((o) => o.kind))).toEqual(new Set(['leaning']));
    expect(new Set(ladders.map((o) => o.kind))).toEqual(new Set(['lying']));
    expect(kettles.filter((o) => o.kind === 'cookstove').length / kettles.length).toBeGreaterThan(0.6);
    for (const o of [...kettles, ...places('oil'), ...places('shade')]) expect(['cookstove', 'workbench', 'wall-shelf', 'cabinet', 'filing-cabinet']).toContain(o.kind);
  });

  it('matches are never kept in water or in a piano', () => {
    const at = places('matches');
    expect(at.length).toBeGreaterThan(200);
    for (const o of at) expect(['urn', 'basin', 'piano', 'sink', 'drain']).not.toContain(o.kind);
  });

  it('there are a few drawers and shelves to look in, and never an empty one', () => {
    const n = rooms.map((r) => r.objects.filter((o) => o.searchable).length);
    const mean = n.reduce((a, b) => a + b, 0) / n.length;
    expect(mean).toBeGreaterThan(1.5);
    expect(mean).toBeLessThan(3.5);
    for (const r of rooms) for (const o of r.objects) if (o.searchable) expect(o.hidden.length).toBeGreaterThan(0);
  });

  it('a broom or ladder she has taken is no longer there', () => {
    let n = 0;
    for (const room of rooms.slice(0, 80)) {
      const alone = room.objects.filter((o) => o.kind === 'leaning' || o.kind === 'lying');
      let st = initialState(room);
      for (const o of alone) expect(isGone(st, o)).toBe(false);
      for (const a of solve(room).walkthrough) {
        st = applyAction(room, st, a).state;
        const o = a.type === 'take' ? alone.find((x) => x.out?.some((c) => c.id === a.contentId)) : undefined;
        if (!o) continue;
        expect(isGone(st, o)).toBe(true);
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
});
