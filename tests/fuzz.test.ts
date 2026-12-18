// Generator fuzzing: 10,000 rooms across random seeds and room numbers 1-300.
// Every room must be fair, fallbacks must be rare, and the mechanic mix must
// stay varied. A failing case prints its seed so it can be replayed.

import { describe, expect, it } from 'vitest';
import { generateRoom } from '../src/generator/generate';
import { validateRoom } from '../src/generator/solver';
import { Rng } from '../src/core/rng';
import type { RecentRoom } from '../src/core/types';

const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const ROOMS = Number(env.FUZZ_ROOMS ?? 10_000);

describe('generator fuzz', () => {
  it(`builds ${ROOMS} fair rooms`, () => {
    const rng = new Rng(20261209);
    let fallbacks = 0;
    let attempts = 0;
    const mechanicCounts = new Map<string, number>();
    const areaCounts = new Map<number, number>();
    const failures: string[] = [];
    let maxMs = 0;

    for (let i = 0; i < ROOMS; i++) {
      const runSeed = rng.nextU32();
      const roomNumber = rng.range(1, 300);
      const recent: RecentRoom[] = [];
      const t0 = performance.now();
      const room = generateRoom(runSeed, roomNumber, recent);
      maxMs = Math.max(maxMs, performance.now() - t0);
      const report = validateRoom(room);
      if (!report.fair) failures.push(`runSeed=${runSeed} room=${roomNumber}: ${report.problems.join('; ')}`);
      if (room.fallback) fallbacks++;
      attempts += room.attempts;
      for (const m of room.mechanics) mechanicCounts.set(m, (mechanicCounts.get(m) ?? 0) + 1);
      areaCounts.set(room.areas.length, (areaCounts.get(room.areas.length) ?? 0) + 1);
    }

    console.log(
      `rooms=${ROOMS} fallbacks=${fallbacks} (${((100 * fallbacks) / ROOMS).toFixed(2)}%) avgAttempts=${(attempts / ROOMS).toFixed(2)} slowest=${maxMs.toFixed(1)}ms`,
    );
    console.log(`mechanics ${JSON.stringify(Object.fromEntries(mechanicCounts))} areas ${JSON.stringify(Object.fromEntries(areaCounts))}`);

    expect(failures.slice(0, 5)).toEqual([]);
    expect(fallbacks / ROOMS).toBeLessThan(0.01);
    expect(attempts / ROOMS).toBeLessThan(3);
    // Every puzzle still turns up, and none is in every house but the few things houses are built from.
    for (const m of ['count-code', 'picture-code', 'clock-code', 'key-lock', 'tool-lock', 'gear-lock', 'ladder-lock', 'hidden-object', 'secret-spot', 'rug-spot', 'photo-spot', 'scene-spot', 'map-spot', 'lift-spot', 'tile-code', 'slide-code', 'slide-color', 'power-lock', 'pipe-plan', 'ink-code', 'volume-code', 'piano-code', 'steam-code', 'shadow-code', 'urn-spot', 'chimney-spot', 'drain-spot', 'chandelier-spot', 'letter-code', 'night-code', 'cast-spot', 'bucket-spot', 'canvas-spot', 'poke-spot', 'mouse-spot', 'keyhole-part', 'water']) {
      expect((mechanicCounts.get(m) ?? 0) / ROOMS, m).toBeGreaterThan(/-spot$|^(steam|shadow|letter|night)-code$|^(piano-code|pipe-plan|keyhole-part|water|key-lock)$/.test(m) && !/rug|photo|scene|map|lift|secret/.test(m) ? 0.06 : 0.001);
    }
  }, 600_000);
});
