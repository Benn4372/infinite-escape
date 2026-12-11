import { describe, expect, it } from 'vitest';
import { between, cameraFor, FULL } from '../src/ui/motion';

describe('camera move', () => {
  const near = cameraFor({ x: 1300, y: 700, w: 120, h: 90 });

  it('flies in a straight line, not one axis then the other', () => {
    const c = (b: { x: number; y: number; w: number; h: number }) => [b.x + b.w / 2, b.y + b.h / 2] as const;
    const [ax, ay] = c(FULL);
    const [bx, by] = c(near);
    for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
      const [x, y] = c(between(FULL, near, t));
      // How far along each axis it has got is the same.
      expect((x - ax) / (bx - ax)).toBeCloseTo((y - ay) / (by - ay), 6);
    }
  });

  it('starts and ends where it should and stays in the room', () => {
    expect(between(FULL, near, 0)).toEqual(FULL);
    const end = between(FULL, near, 1);
    for (const k of ['x', 'y', 'w', 'h'] as const) expect(end[k]).toBeCloseTo(near[k], 6);
    for (let t = 0; t <= 1; t += 0.05) {
      const b = between(FULL, near, t);
      expect(b.x).toBeGreaterThanOrEqual(-1e-6);
      expect(b.y).toBeGreaterThanOrEqual(-1e-6);
      expect(b.x + b.w).toBeLessThanOrEqual(1600 + 1e-6);
      expect(b.y + b.h).toBeLessThanOrEqual(1000 + 1e-6);
    }
  });
});
