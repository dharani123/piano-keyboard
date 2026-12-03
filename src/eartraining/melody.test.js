import { describe, expect, it } from 'vitest';
import { contour, melodyRounds, METHODS, motif, nextWeights, phrase, skeleton } from './melody.js';

const POOL = ['G', 'A', 'B', 'C+'];
// a fixed sequence, so the proportions below are the same every run
const seeded = (a = 1) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

describe('melodious patterns', () => {
  const rounds = melodyRounds(POOL, 6, 2000, seeded());
  const paths = rounds.map(r => r.map(x => POOL.indexOf(x)));
  const moves = paths.flatMap(p => p.slice(1).map((x, i) => x - p[i]));
  const share = f => moves.filter(f).length / moves.length;

  it('are six swaras from the pool, at least three different, never the same pattern twice running', () => {
    rounds.forEach((r, i) => {
      expect(r).toHaveLength(6);
      r.forEach(x => expect(POOL).toContain(x));
      expect(new Set(r).size).toBeGreaterThanOrEqual(3);
      if (i) expect(r).not.toEqual(rounds[i - 1]);
    });
  });
  it('never play one swara three times running', () => {
    rounds.forEach(r => r.forEach((x, i) => expect(i > 1 && x === r[i - 1] && x === r[i - 2]).toBe(false)));
  });
  it('in a small pool, move mostly by step, with skips and some jumps', () => {
    expect(share(m => Math.abs(m) === 1)).toBeGreaterThan(0.45);
    expect(share(m => Math.abs(m) === 2)).toBeGreaterThan(0.1);
    expect(share(m => Math.abs(m) === 3)).toBeGreaterThan(0.01);
  });
  it('over all white keys, move like the Decoded songs: steps, skips and jumps mixed', () => {
    // the songs (2026-11-28): 13% repeats, 57% steps, 19% skips, 10% jumps, 2% leaps; leaps left out for now
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const ps = melodyRounds(white, 8, 2000, seeded(7)).map(r => r.map(x => white.indexOf(x)));
    const ms = ps.flatMap(p => p.slice(1).map((x, i) => Math.abs(x - p[i])));
    const of = f => ms.filter(f).length / ms.length;
    expect(of(m => m === 0)).toBeCloseTo(0.13, 1);
    expect(of(m => m === 1)).toBeCloseTo(0.57, 1);
    expect(of(m => m === 2)).toBeCloseTo(0.19, 1);
    expect(of(m => m === 3 || m === 4)).toBeCloseTo(0.1, 1);
    expect(of(m => m >= 5)).toBe(0); // no leaps for now (the user, 2026-11-28)
  });
  it('skips and jumps lean towards Sa Ga Pa', () => {
    const w = nextWeights(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'], [5]); // from Da, a skip either way
    expect(w[7]).toBeGreaterThan(w[3]); // up to upper Sa rather than down to Ma
  });
  it('end on any of the swaras, each about as often', () => {
    POOL.forEach(x => {
      const share = rounds.filter(r => r[5] === x).length / rounds.length;
      expect(share).toBeGreaterThan(0.2);
      expect(share).toBeLessThan(0.3);
    });
  });
  it('turn back after a jump, and Ni leans to upper Sa', () => {
    const [, da, , sa] = nextWeights(POOL, [0, 2]); // Pa Ni
    expect(da).toBeGreaterThan(sa);
    const fromNi = nextWeights(POOL, [2]);
    expect(fromNi[3]).toBeGreaterThan(fromNi[1]);
  });
  it('sometimes repeat the first half, the same or a swara higher or lower', () => {
    const inHalves = paths.filter(p => new Set([0, 1, 2].map(i => p[i + 3] - p[i])).size === 1);
    expect(inHalves.length / paths.length).toBeGreaterThan(0.1);
  });
  it('works for every Play it back size in every unit', () => {
    [['C', 'D'], ['C', 'D', 'E'], ['C', 'D', 'E', 'F'], ['G', 'A'], ['G', 'A', 'B'], POOL, ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+']].forEach(pool =>
      [2, 3, 4, 5, 6].forEach(n => {
        const r = melodyRounds(pool, n, 200, seeded(n));
        expect(r).toHaveLength(200);
        r.forEach(x => expect(x).toHaveLength(n));
        pool.forEach(x => expect(r.some(p => p.at(-1) === x)).toBe(true));
      }));
  });
});

describe('the ways a pattern is made', () => {
  const made = (make, n = 6, ...rest) => {
    const random = seeded(n);
    return Array.from({ length: 2000 }, () => make(POOL, n, random, ...rest)).filter(Boolean);
  };
  it('each gives enough patterns of 3 to 6 and 8, all inside the pool', () => {
    METHODS.forEach(({ make }) => [3, 4, 5, 6, 8].forEach(n => {
      const paths = made(make, n);
      expect(paths.length).toBeGreaterThan(100);
      paths.forEach(p => {
        expect(p).toHaveLength(n);
        p.forEach(i => expect(POOL[i]).toBeDefined());
      });
    }));
  });
  it('a contour keeps its shape', () => {
    made(contour, 4, 'rising').forEach(p => p.forEach((x, i) => i && expect(x).toBeGreaterThanOrEqual(p[i - 1])));
    const signs = p => p.slice(1).map((x, i) => Math.sign(x - p[i])).filter(Boolean).filter((s, i, a) => s !== a[i - 1]);
    made(contour, 6, 'arch').forEach(p => expect(signs(p)).toEqual([1, -1]));
    made(contour, 6, 'valley').forEach(p => expect(signs(p)).toEqual([-1, 1]));
    made(contour, 6, 'wave').forEach(p => expect(signs(p)).toEqual([1, -1, 1]));
  });
  it('a motif comes back backwards or upside down', () => {
    const moves = p => p.slice(1).map((x, i) => x - p[i] + 0);
    const of3 = v => made(motif, 6, v).map(p => [moves(p.slice(0, 3)), moves(p.slice(3))]);
    // a motif of 3, or three of 2; only the first kind has halves to compare
    const flips = of3('upside down').filter(([a, b]) => a.every((x, i) => x + b[i] === 0));
    expect(flips.length).toBeGreaterThan(100);
    const back = of3('backwards').filter(([a, b]) => a.every((x, i) => x + b[1 - i] === 0));
    expect(back.length).toBeGreaterThan(100);
  });
  it('an answer goes the other way from its opening', () => {
    made(phrase).forEach(p => expect((p[2] - p[0]) * (p[5] - p[2])).toBeLessThanOrEqual(0));
  });
  it('a skeleton is filled in by steps and skips between different main swaras', () => {
    made(skeleton).forEach(p => p.slice(1).forEach((x, i) => expect(Math.abs(x - p[i])).toBeLessThanOrEqual(2)));
  });
});
