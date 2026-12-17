import { describe, expect, it } from 'vitest';
import { hintFor } from '../src/core/hints';
import { applyAction, initialState, type PlayAction } from '../src/core/play';
import type { Room, RoomState } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { solve } from '../src/generator/solver';
import { clockmakerHouse } from '../src/levels/clockmaker';

/** Plays a room through, asking for a hint before every action. */
function hintsAlongTheWay(room: Room): { asked: number; states: RoomState[] } {
  const walk: PlayAction[] = solve(room).walkthrough;
  let rs = initialState(room);
  const states: RoomState[] = [];
  let asked = 0;
  for (const a of walk) {
    const h = hintFor(room, rs);
    expect(h, 'a hint is always there until she is out').not.toBeNull();
    expect(h?.key).not.toBe('stuck');
    expect(h?.steps.length).toBe(3);
    for (const s of h?.steps ?? []) expect(s.length).toBeGreaterThan(8);
    asked++;
    states.push(rs);
    rs = applyAction(room, rs, a).state;
  }
  expect(rs.escaped).toBe(true);
  expect(hintFor(room, rs)).toBeNull();
  return { asked, states };
}

describe('hints', () => {
  it('has a three-step hint at every moment of a generated room', () => {
    for (const [seed, n] of [[3, 1], [8, 6], [21, 18], [44, 40]] as const) hintsAlongTheWay(generateRoom(seed, n));
  });

  it('has a hint at every moment of the house', () => {
    hintsAlongTheWay(clockmakerHouse());
  });

  it('works from wherever she has got to, even after doing things in her own order', () => {
    const room = generateRoom(5, 12);
    let rs = initialState(room);
    // Wander: search everything in reach first, then ask.
    for (const o of room.objects.filter((x) => x.areaId === rs.currentArea && x.searchable)) rs = applyAction(room, rs, { type: 'search', objectId: o.id }).state;
    const h = hintFor(room, rs);
    expect(h?.key).not.toBe('stuck');
  });

  it('the last step of a puzzle-lock hint gives the answer', () => {
    let checked = 0;
    for (let seed = 1; seed < 30 && checked < 5; seed++) {
      const room = generateRoom(seed, 9);
      const walk = solve(room).walkthrough;
      let rs = initialState(room);
      for (const a of walk) {
        if (a.type === 'enter-code') {
          const h = hintFor(room, rs);
          const lock = room.locks.find((l) => l.id === a.lockId);
          if (h && lock?.kind === 'code' && h.key === JSON.stringify(a)) {
            expect(h.steps[2]).toMatch(/Turn the dials|Turn the color wheels|Roll the wheels|Press|Set the hands|Turn the \w+ valve, then|Play [A-G] \(the \d+\w\w white key/);
            checked++;
          }
        }
        rs = applyAction(room, rs, a).state;
      }
    }
    expect(checked).toBeGreaterThan(2);
  });
});
