import { describe, it, expect } from 'vitest';
import { isRoot, droneSa } from './root.js';
import { EAR_UNITS, ROOT_UNIT } from './curriculum.js';

describe('identify root', () => {
  const lessons = ROOT_UNIT.lessons;

  it('has five lessons in its own unit, one opening each day of the week of 2026-11-30, not in the tab since 2026-12-08', () => {
    expect(EAR_UNITS.some(u => u.title === 'Identify Root')).toBe(false);
    expect(ROOT_UNIT.title).toBe('Identify Root');
    expect(lessons).toHaveLength(5);
    expect(lessons.map(l => l.opensOn)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  });

  it('asks 10 Sas from each lesson\'s keys', () => {
    const pools = [[0, 7], [0, 5, 7], [0, 2, 5, 7, 9], [0, 2, 4, 5, 7, 9, 11], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
    lessons.forEach((l, i) => {
      const seen = new Set();
      for (let k = 0; k < 60; k++) {
        const qs = l.exercise.make();
        expect(qs).toHaveLength(10);
        qs.forEach(q => seen.add(q.sa));
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(pools[i]);
    });
  });

  it('takes Sa in any octave but not Pa, and keeps the drone in humming range', () => {
    expect(isRoot(7, 7)).toBe(true);
    expect(isRoot(2, 7)).toBe(false);
    for (let sa = 0; sa < 12; sa++) {
      expect(droneSa(sa)).toBeGreaterThanOrEqual(-5);
      expect(droneSa(sa)).toBeLessThanOrEqual(6);
      expect((droneSa(sa) + 12) % 12).toBe(sa);
    }
  });
});
