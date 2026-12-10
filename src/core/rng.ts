// Deterministic randomness for the generator.
//
// Rules (see the technical design doc, "Determinism rules"):
// - never Math.random() in generator code
// - integer-only arithmetic for picks (no Math.sin/exp/pow)
// - sub-streams are derived by name, so adding a draw in one concern
//   never shifts the values drawn in another

/** 32-bit string hash (FNV-1a), integer-only. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** splitmix32: turns one 32-bit seed into a well-mixed 32-bit value. */
export function splitmix32(seed: number): number {
  let z = (seed + 0x9e3779b9) | 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
  return (z ^ (z >>> 16)) >>> 0;
}

/** Combine several numbers/strings into one seed. */
export function mixSeed(...parts: (number | string)[]): number {
  let h = 0x2545f491;
  for (const p of parts) {
    const v = typeof p === 'number' ? p >>> 0 : hashString(p);
    h = splitmix32(h ^ v);
  }
  return h;
}

export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: number) {
    this.a = splitmix32(seed);
    this.b = splitmix32(this.a);
    this.c = splitmix32(this.b);
    this.d = splitmix32(this.c);
    for (let i = 0; i < 12; i++) this.nextU32();
  }

  /** sfc32 step: next unsigned 32-bit integer. */
  nextU32(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Integer in [0, n). Rejection sampling keeps it unbiased. */
  int(n: number): number {
    if (n <= 0) throw new Error(`Rng.int: n must be positive, got ${n}`);
    const limit = 0x100000000 - (0x100000000 % n);
    let x = this.nextU32();
    while (x >= limit) x = this.nextU32();
    return x % n;
  }

  /** Integer in [lo, hi], inclusive. */
  range(lo: number, hi: number): number {
    return lo + this.int(hi - lo + 1);
  }

  /** True with probability num/den. */
  chance(num: number, den: number): boolean {
    return this.int(den) < num;
  }

  pick<T>(items: readonly T[]): T {
    return items.at(this.int(items.length)) as T;
  }

  /** Weighted pick with integer weights. Items with weight 0 are never picked. */
  weighted<T>(items: readonly T[], weight: (item: T) => number): T {
    let total = 0;
    for (const it of items) total += Math.max(0, Math.floor(weight(it)));
    if (total <= 0) throw new Error('Rng.weighted: all weights are zero');
    let r = this.int(total);
    for (const it of items) {
      const w = Math.max(0, Math.floor(weight(it)));
      if (r < w) return it;
      r -= w;
    }
    throw new Error('unreachable');
  }

  shuffle<T>(items: readonly T[]): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      const tmp = out[i] as T;
      out[i] = out[j] as T;
      out[j] = tmp;
    }
    return out;
  }
}

/** A named sub-stream of a room seed. */
export function stream(roomSeed: number, name: string): Rng {
  return new Rng(mixSeed(roomSeed, name));
}
