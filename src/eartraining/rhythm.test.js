import { describe, expect, it } from 'vitest';
import { rhythm } from './rhythm.js';

const seeded = (a = 1) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gaps = at => at.slice(1).map((x, i) => x - at[i]);

describe('rhythms for Play it back', () => {
  [3, 4, 5, 6, 8].forEach(n => [undefined, 2, 3].forEach(group => {
    const random = seeded(n);
    const all = Array.from({ length: 500 }, () => rhythm(n, group, random));
    it(`${n} notes${group ? ` in groups of ${group}` : ''} start on the beat, end on a beat and fit two bars`, () => {
      all.forEach(at => {
        expect(at).toHaveLength(n);
        expect(at[0]).toBe(0);
        expect(at.at(-1) % 1).toBe(0);
        expect(at.at(-1)).toBeLessThan(8);
        gaps(at).forEach(g => expect([0.5, 1, 1.5, 2]).toContain(g));
      });
    });
    it(`${n} notes${group ? ` in groups of ${group}` : ''} vary`, () => {
      expect(new Set(all.map(String)).size).toBeGreaterThan(1);
    });
  }));
  it('without groups, the last note starts where it can last two beats or more', () => {
    const random = seeded();
    for (let i = 0; i < 500; i++) expect(rhythm(6, undefined, random).at(-1) % 2).toBe(0);
  });
  it('a repeated group has the same rhythm again', () => {
    const random = seeded();
    for (let i = 0; i < 500; i++) {
      const g = gaps(rhythm(6, 3, random));
      expect(g.slice(3, 4)).toEqual(g.slice(0, 1));
    }
  });
});
