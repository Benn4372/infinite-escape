import { describe, expect, it } from 'vitest';
import { applyAction, holderOf, initialState } from '../src/core/play';
import { generateRoom } from '../src/generator/generate';
import { solve } from '../src/generator/solver';
import { boxFor } from '../src/ui/ObjectArt';
import { pickupSpots } from '../src/ui/pickups';
import { slotCenter } from '../src/ui/theme';

describe('what the solver does, she can do by clicking', () => {
  it('everything there is to take is drawn somewhere she can click it', () => {
    const missing = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const room = generateRoom(seed, 1 + (seed % 30));
      let st = initialState(room);
      for (const a of solve(room).walkthrough) {
        if (a.type === 'take') {
          const o = holderOf(room, a.contentId);
          const loose = o?.loose?.some((c) => c.id === a.contentId);
          if (!o || (!loose && !pickupSpots(room, st, o, boxFor(o, slotCenter(o.slot))).some((s) => s.id === a.contentId))) missing.add(o?.kind ?? 'nowhere');
        }
        st = applyAction(room, st, a).state;
      }
      expect(st.escaped).toBe(true);
    }
    expect([...missing]).toEqual([]);
  });
});
