import { describe, it, expect } from 'vitest';
import { KINDS, qaPatterns } from './questionAnswer.js';
import { EAR_LESSONS } from './curriculum.js';

const POOL = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
const idx = names => names.map(n => POOL.indexOf(n));

describe('Play it back: 6 notes Q and A', () => {
  for (const kind of KINDS) {
    it(`makes ${kind.title} patterns`, () => {
      for (const { names, rhythm } of qaPatterns(POOL, 200, [kind.id])) {
        expect(names).toHaveLength(6);
        expect(names.every(n => POOL.includes(n))).toBe(true);
        expect(rhythm).toHaveLength(6);
        const [q, a] = [idx(names.slice(0, 3)), idx(names.slice(3))];
        if (kind.id === 'home') {
          expect(['D', 'G', 'B']).toContain(names[2]);
          expect(['C', 'C+']).toContain(names[5]);
        }
        if (kind.id === 'updown') {
          expect(q[0] < q[1] && q[1] < q[2]).toBe(true);
          expect(a[0] > a[1] && a[1] > a[2]).toBe(true);
        }
        if (kind.id === 'samestart') expect([a[0], a[1]]).toEqual([q[0], q[1]]);
        if (kind.id === 'echo') expect(a).toEqual(q);
        if (kind.id === 'sequence') expect(Math.abs(a[0] - q[0])).toBe(1);
        if (kind.id === 'sequence') expect(a.map((x, i) => x - q[i])).toEqual(Array(3).fill(a[0] - q[0]));
        if (kind.id === 'mirror') expect(a.map((x, i) => x - q[0])).toEqual(q.map(x => q[0] - x));
      }
    });
  }

  it('mixes every kind; the lesson is not in the list', () => {
    expect(new Set(qaPatterns(POOL, 12).map(m => m.kind)).size).toBe(KINDS.length);
    expect(EAR_LESSONS.some(l => l.id.endsWith('qa'))).toBe(false); // removed from the list 2026-12-03
  });
});
