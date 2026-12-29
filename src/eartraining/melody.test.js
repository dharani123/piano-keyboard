import { describe, expect, it } from 'vitest';
import { contour, fallHome, fourSwaras, jumpOut, melodyRounds, roundHome, METHODS, motif, nextWeights, phrase, runAndTurn, skeleton, swing, TURNS } from './melody.js';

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
  it('play one swara three times running now and then, never four', () => {
    // three running was never allowed until 2026-12-21; the Decoded songs do it (21% of their repeats)
    rounds.forEach(r => r.forEach((x, i) => expect(i > 2 && x === r[i - 1] && x === r[i - 2] && x === r[i - 3]).toBe(false)));
    const threes = rounds.filter(r => r.some((x, i) => i > 1 && x === r[i - 1] && x === r[i - 2])).length;
    expect(threes / rounds.length).toBeGreaterThan(0.01);
    expect(threes / rounds.length).toBeLessThan(0.2);
  });
  it('in a small pool, move mostly by step, with skips and some jumps', () => {
    expect(share(m => Math.abs(m) === 1)).toBeGreaterThan(0.45);
    expect(share(m => Math.abs(m) === 2)).toBeGreaterThan(0.1);
    expect(share(m => Math.abs(m) === 3)).toBeGreaterThan(0.01);
  });
  it('over all white keys, move mostly by step, with skips and jumps mixed in', () => {
    // the songs (2026-11-28): 13% repeats, 57% steps, 19% skips, 10% jumps, 2% leaps; leaps left out for now
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const ps = melodyRounds(white, 8, 2000, seeded(7)).map(r => r.map(x => white.indexOf(x)));
    const ms = ps.flatMap(p => p.slice(1).map((x, i) => Math.abs(x - p[i])));
    const of = f => ms.filter(f).length / ms.length;
    // more steps than the songs since the user raised fall home, four swaras, run and turn and swing
    // (2026-12-23): before, about 14% repeats, 58% steps, 19% skips, 10% jumps
    expect(of(m => m === 0)).toBeCloseTo(0.11, 1);
    expect(of(m => m === 1)).toBeCloseTo(0.68, 1);
    expect(of(m => m === 2)).toBeCloseTo(0.14, 1);
    expect(of(m => m === 3 || m === 4)).toBeCloseTo(0.08, 1);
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
    // all that fit the pool (round home needs swaras both sides of a Sa; it has its own test)
    METHODS.filter(({ fits }) => !fits || fits(POOL)).forEach(({ make }) => [3, 4, 5, 6, 8].forEach(n => {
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
  it('fall home climbs first, then comes down to its last swara by steps and stays', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const random = seeded(3);
    const paths = Array.from({ length: 2000 }, () => fallHome(white, 8, random, 0)).filter(Boolean);
    expect(paths.length).toBeGreaterThan(500);
    paths.forEach(p => {
      expect(p.at(-1)).toBe(0); // down to Sa
      const top = p.indexOf(Math.max(...p));
      expect(top).toBeLessThanOrEqual(4); // high early
      p.slice(0, top + 1).forEach((x, i) => i && expect(x).toBeGreaterThanOrEqual(p[i - 1]));
      p.slice(top + 1).forEach((x, i) => expect([0, -1]).toContain(x - p[top + i]));
    });
  });
  it('turn round a neighbour, and answer a skip with a skip back, as the songs do', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const afterStep = nextWeights(white, [3, 4]); // Ma Pa
    expect(afterStep[3]).toBeGreaterThan(afterStep[5] * 1.5); // back to Ma rather than on to Da
    const afterSkip = nextWeights(white, [2, 4]); // Ga Pa
    expect(afterSkip[2]).toBeGreaterThan(nextWeights(white, [4])[2]); // a skip back is likelier than from Pa alone
  });
  it('four swaras stays on four side by side, using them all', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const random = seeded(5);
    const paths = Array.from({ length: 2000 }, () => fourSwaras(white, 8, random)).filter(Boolean);
    expect(paths.length).toBeGreaterThan(500);
    paths.forEach(p => {
      expect(Math.max(...p) - Math.min(...p)).toBe(3);
      expect(new Set(p).size).toBe(4);
    });
  });
  it('round home dips below Sa, comes back to it, then goes above (or the other way)', () => {
    const pool = ['F', 'G', 'A', 'B', 'C+', 'D', 'E', 'F+']; // a hidden scale: Sa in the middle
    const random = seeded(11);
    const paths = Array.from({ length: 2000 }, () => roundHome(pool, 8, random)).filter(Boolean);
    expect(paths.length).toBeGreaterThan(1000);
    paths.forEach(p => {
      const q = p[0] === 4 ? p.slice(1) : p; // it may start on Sa
      const side = Math.sign(q[0] - 4); // first one side of Sa...
      expect(side).not.toBe(0);
      const back = q.indexOf(4); // ...back to Sa...
      q.slice(0, back).forEach(i => expect(Math.sign(i - 4)).toBe(side));
      expect(Math.sign(q[back + 1] - 4)).toBe(-side); // ...then the other side
    });
    expect(roundHome(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'], 6, random)).toBeNull(); // no Sa with swaras both sides
  });
  it('run and turn: steps, with a turn of three in the middle, two from 9 notes (the user, 2026-12-23)', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const shapes = Object.values(TURNS).map(t => t.join());
    const random = seeded(13);
    [5, 6, 8, 9, 12].forEach(n => {
      const paths = Array.from({ length: 2000 }, () => runAndTurn(white, n, random)).filter(Boolean);
      expect(paths.length).toBeGreaterThan(200);
      const seen = new Set();
      paths.forEach(p => {
        expect(p).toHaveLength(n);
        expect(p.turns).toHaveLength(n < 9 ? 1 : 2);
        p.turns.forEach(t => {
          expect(t).toBeGreaterThan(0);
          expect(t + 3).toBeLessThan(n);
          const shape = [0, 1, 2].map(k => p[t + k] - p[t]).join();
          expect(shapes).toContain(shape);
          seen.add(shape);
        });
        const inTurn = i => p.turns.some(t => i === t + 1 || i === t + 2);
        p.forEach((x, i) => i && !inTurn(i) && expect(Math.abs(x - p[i - 1])).toBe(1));
      });
      expect(seen.size).toBe(6);
    });
    expect(runAndTurn(white, 4, random)).toBeNull();
  });
  it('run and turn puts its turn on a beat of a rhythm already made', () => {
    const starts = [0, 0.5, 1, 1.75, 2, 2.5, 3, 4]; // of the places for a turn (1 to 4), 2 and 4 are on beats
    const random = seeded(17);
    const paths = Array.from({ length: 500 }, () => runAndTurn(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'], 8, random, starts)).filter(Boolean);
    expect(new Set(paths.map(p => p.turns[0]))).toEqual(new Set([2, 4]));
  });
  it('swing goes up and back, down and back, then up (the user, 2026-12-23)', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const random = seeded(19);
    const of = n => Array.from({ length: 1000 }, () => swing(white, n, random)).filter(Boolean);
    [6, 7, 8, 10, 12].forEach(n => {
      const paths = of(n);
      expect(paths.length).toBeGreaterThan(500);
      paths.forEach(p => {
        expect(p).toHaveLength(n);
        p.forEach(i => expect(white[i]).toBeDefined());
        expect(p.slice(0, 5).map(i => i - p[0])).toEqual([0, 1, 0, -1, 0]);
        expect(p[5]).toBeGreaterThan(p[0]);
      });
    });
    expect(new Set(of(7).map(p => p.slice(5).map(i => i - p[0]).join()))).toEqual(new Set(['1,2', '2,1']));
    expect(swing(white, 5, random)).toBeNull();
  });
  it('from 10 notes the swing is mostly answered, coming down by steps, as in the Kaththi Theme (the user, 2026-12-23)', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const random = seeded(29);
    const answer = [1, 2, 3, 2, 1, 0, -1];
    [10, 11, 12, 13, 14, 16].forEach(n => {
      const paths = Array.from({ length: 1000 }, () => swing(white, n, random)).filter(Boolean);
      expect(paths.length).toBeGreaterThan(500);
      const k = Math.min(7, n - 7);
      const answered = paths.filter(p => p.slice(7, 7 + k).map(i => i - p[0]).join() === answer.slice(-k).join());
      expect(answered.length / paths.length).toBeGreaterThan(0.6);
      paths.forEach(p => { expect(p).toHaveLength(n); p.forEach(i => expect(white[i]).toBeDefined()); });
    });
  });
  it('a skeleton is filled in by steps and skips between different main swaras', () => {
    made(skeleton).forEach(p => p.slice(1).forEach((x, i) => expect(Math.abs(x - p[i])).toBeLessThanOrEqual(2)));
  });
  it('jump out stays round three swaras, jumps out once and comes back to the middle (the user, 2026-12-23)', () => {
    const white = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
    const random = seeded(23);
    [5, 6, 8, 12].forEach(n => {
      const paths = Array.from({ length: 1000 }, () => jumpOut(white, n, random)).filter(Boolean);
      expect(paths.length).toBeGreaterThan(300);
      const ways = new Set();
      paths.forEach(p => {
        expect(p).toHaveLength(n);
        p.forEach(i => expect(white[i]).toBeDefined());
        // the jump: the first swara three from the one after it, with those before beside that one
        const at = p.findIndex((x, i) => i >= 3 && i < n - 1 && Math.abs(x - p[i + 1]) === 3
          && p.slice(0, i).every(y => Math.abs(y - p[i + 1]) <= 1));
        expect(at).toBeGreaterThanOrEqual(3);
        ways.add(Math.sign(p[at] - p[at + 1]));
        p.slice(at + 1, at + 5).forEach(y => expect(Math.abs(y - p[at + 1])).toBeLessThanOrEqual(1));
      });
      expect(ways).toEqual(new Set([1, -1]));
    });
    expect(jumpOut(white, 4, random)).toBeNull();
  });
});
