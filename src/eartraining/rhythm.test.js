import { describe, expect, it } from 'vitest';
import { rhythm, spanRhythm } from './rhythm.js';

const seeded = (a = 1) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gaps = at => at.slice(1).map((x, i) => x - at[i]);

describe('rhythms for Play it back', () => {
  [3, 4, 5, 6, 8, 10, 12].forEach(n => [undefined, 2, 3].forEach(group => {
    const random = seeded(n);
    const all = Array.from({ length: 500 }, () => rhythm(n, group, random));
    it(`${n} notes${group ? ` in groups of ${group}` : ''} start on the beat, end on a beat and fit four bars`, () => {
      all.forEach(at => {
        expect(at).toHaveLength(n);
        expect(at[0]).toBe(0);
        expect(at.at(-1) % 1).toBe(0);
        expect(at.at(-1)).toBeLessThan(16);
        gaps(at).forEach(g => expect([0.25, 0.5, 0.75, 1, 1.5, 2]).toContain(g));
      });
    });
    it(`${n} notes${group ? ` in groups of ${group}` : ''} vary`, () => {
      expect(new Set(all.map(String)).size).toBeGreaterThan(1);
    });
  }));
  it('short melodies get eighths too', () => {
    const random = seeded(3);
    for (const n of [3, 4, 5]) {
      const all = Array.from({ length: 400 }, () => gaps(rhythm(n, undefined, random))).flat();
      expect(all.filter(g => g === 0.5).length / all.length).toBeGreaterThan(0.15);
    }
  });
  it('every size gets a similar share of eighths', () => {
    const random = seeded(7);
    for (const n of [4, 6, 8, 10, 12]) {
      let eighths = 0, all = 0;
      for (let i = 0; i < 400; i++) gaps(rhythm(n, undefined, random)).forEach(g => { all++; if (g === 0.5) eighths++; });
      expect(eighths / all).toBeGreaterThan(0.15);
      expect(eighths / all).toBeLessThan(0.6);
    }
  });
  it('a turn starts on a beat, short short long (the user, 2026-12-23)', () => {
    [[5, [1]], [6, [2]], [8, [3]], [10, [2, 6]], [12, [3, 8]]].forEach(([n, turns]) => {
      for (let k = 0; k < 200; k++) {
        const at = rhythm(n, undefined, Math.random, turns);
        expect(at).toHaveLength(n);
        turns.forEach(t => {
          expect(Number.isInteger(at[t])).toBe(true);
          expect(at[t + 1] - at[t]).toBe(at[t + 2] - at[t + 1]);
          expect(at[t + 3] - at[t + 2]).toBeGreaterThan(at[t + 1] - at[t]);
        });
      }
    });
  });
  it('a repeated group has the same rhythm again', () => {
    const random = seeded();
    for (let i = 0; i < 500; i++) {
      const g = gaps(rhythm(6, 3, random));
      expect(g.slice(3, 4)).toEqual(g.slice(0, 1));
    }
  });
});

describe('Play it back in beats (the user, 2026-12-14)', () => {
  [2, 4, 6, 8].forEach(span => it(`${span} beats: the notes fill the time, their number varies, dotted notes come up`, () => {
    const random = seeded(span);
    const counts = new Set();
    const lengths = new Set();
    for (let i = 0; i < 500; i++) {
      const at = spanRhythm(span, random);
      counts.add(at.length);
      expect(at[0]).toBe(0);
      expect(at.length).toBeGreaterThanOrEqual(span >= 4 ? 3 : 2);
      expect(at.at(-1) % 1).toBe(0); // the last note starts on a beat...
      expect([span - 1, span - 2]).toContain(at.at(-1)); // ...and rings to the end
      [...gaps(at), span - at.at(-1)].forEach(g => lengths.add(g));
    }
    expect(counts.size).toBeGreaterThan(span === 2 ? 1 : 2); // 2 beats: 2 to 5 notes
    if (span >= 4) [0.25, 0.75, 1.5].forEach(g => expect(lengths.has(g)).toBe(true));
  }));

  it('keeps to at most 6 notes in 4 beats, 10 in 6 and 12 in 8 (the user, 2026-12-18)', () => {
    const random = seeded(18);
    for (const [span, max] of [[4, 6], [6, 10], [8, 12]]) {
      const counts = new Set();
      for (let i = 0; i < 2000; i++) counts.add(spanRhythm(span, random).length);
      expect(Math.max(...counts)).toBe(max);
    }
  });

  it('the one-beat 16th groups come up, each starting on a beat (the user, 2026-12-17)', () => {
    const random = seeded(17);
    const groups = ['0.5 0.25 0.25', '0.25 0.25 0.5', '0.25 0.25 0.25 0.25', '0.25 0.5 0.25', '0.25 0.75'];
    const seen = new Set();
    for (let i = 0; i < 1000; i++) {
      const at = spanRhythm(8, random);
      const g = gaps(at);
      groups.forEach(text => {
        const cell = text.split(' ').map(Number);
        for (let k = 0; k + cell.length <= g.length; k++) {
          if (at[k] % 1 === 0 && cell.every((x, j) => g[k + j] === x)) seen.add(text);
        }
      });
    }
    expect([...seen].sort()).toEqual([...groups].sort());
  });
});
