import { describe, expect, it } from 'vitest';
import type { Clue } from '../src/core/types';
import { generateRoom } from '../src/generator/generate';
import { solve } from '../src/generator/solver';
import { circledPiece, photoCircle, tearLines } from '../src/ui/Papers';

type PhotoClue = Extract<Clue, { kind: 'photo' }>;

describe('the torn photo', () => {
  it('has the circle whole on one piece, never cut by a tear', () => {
    let seen = 0;
    for (let seed = 1; seed <= 1500; seed++) {
      const room = generateRoom(seed, 1 + (seed % 4));
      const piece = room.clues.find((c): c is PhotoClue => c.kind === 'photo');
      if (!piece) continue;
      seen++;
      const c = photoCircle(room, piece);
      expect(c).toBeDefined();
      if (!c) continue;
      const tears = tearLines(piece.of, { from: c.cx - c.rx, to: c.cx + c.rx });
      // The ragged edge swings about 36 either way; every inner tear stays clear of the circle.
      for (const t of tears.slice(1, -1)) expect(t <= c.cx - c.rx - 36 || t >= c.cx + c.rx + 36).toBe(true);
      // Every piece is still a real piece of paper.
      for (let k = 0; k < piece.of; k++) expect((tears[k + 1] as number) - (tears[k] as number)).toBeGreaterThan(150);
      const k = circledPiece(room, piece);
      expect(k).toBeGreaterThanOrEqual(0);
      expect(k).toBeLessThan(piece.of);
    }
    expect(seen).toBeGreaterThan(40);
  });

  it('puts every piece in the house, and she has them all before the circled spot is needed', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const room = generateRoom(seed, 1);
      const pieces = room.clues.filter((c): c is PhotoClue => c.kind === 'photo');
      if (!pieces.length) continue;
      const walk = solve(room).walkthrough;
      const taken = pieces.map((p) => walk.findIndex((a) => a.type === 'take' && a.contentId === p.id));
      const used = walk.findIndex((a) => a.type === 'reveal' && a.objectId === pieces[0]?.markId);
      expect(taken.every((i) => i >= 0)).toBe(true);
      expect(used).toBeGreaterThan(Math.max(...taken));
    }
  });
});
