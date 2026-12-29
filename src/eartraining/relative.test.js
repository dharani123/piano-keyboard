import { describe, it, expect } from 'vitest';
import { relativeRounds, moveText } from './relative.js';
import { EAR_UNITS, EAR_LESSONS } from './curriculum.js';

describe('relative pitch', () => {
  it('picks a new root every time and another key of the pool', () => {
    const pool = ['C', 'C#', 'D', 'D#'];
    const rounds = relativeRounds(pool, 400);
    expect(rounds).toHaveLength(400);
    rounds.forEach((r, i) => {
      expect(pool).toContain(r.root);
      expect(pool).toContain(r.target);
      expect(r.target).not.toBe(r.root);
      if (i) expect(r.root).not.toBe(rounds[i - 1].root);
    });
    expect(new Set(rounds.map(r => `${r.root} ${r.target}`)).size).toBe(12); // every pair comes
  });

  it('says how far the second key is, up or down', () => {
    const n = (semitone, oct = 0) => ({ semitone, oct });
    expect(moveText(n(4), n(5))).toBe('1 semitone up');
    expect(moveText(n(0, 1), n(9))).toBe('3 semitones down');
    expect(moveText(n(0), n(0, 1))).toBe('12 semitones up');
  });

  it('every unit has a Relative Pitch section on its own keys, unscored', () => {
    const lessons = EAR_LESSONS.filter(l => l.exercise.type === 'relative');
    expect(lessons.map(l => l.unit)).toEqual(EAR_UNITS.map((_, i) => i));
    for (const l of lessons) {
      expect(l.sectionTitle).toBe('Relative Pitch');
      expect(l.num).toBe(`${l.unit + 1}.2.1`);
      expect(l.unscored).toBe(true);
      const qs = l.exercise.make();
      expect(qs).toHaveLength(20);
      const top = EAR_UNITS[l.unit].pool.includes('E+') ? 16 : 12;
      for (const q of qs) for (const x of [q.root, q.target]) {
        expect(x.semitone + 12 * x.oct).toBeGreaterThanOrEqual(0);
        expect(x.semitone + 12 * x.oct).toBeLessThanOrEqual(top);
        expect(x.swara).toBeTruthy();
      }
    }
  });
});
