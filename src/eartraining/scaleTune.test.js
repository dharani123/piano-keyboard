import { describe, it, expect } from 'vitest';
import { scalePool, hiddenScaleTune } from './scaleTune.js';

describe('scalePool', () => {
  it('names every note once, also past upper Sa (the user, 2026-12-14)', () => {
    for (let root = 0; root < 12; root++) for (const q of ['major', 'minor']) for (const top of [12, 16]) {
      const { pitches, labels } = scalePool(root, q, top);
      expect(new Set(labels).size).toBe(labels.length);
      expect(Math.max(...pitches)).toBeLessThanOrEqual(top);
    }
  });

  it('keeps the old names up to upper Sa, and names D major to upper Ga by degree', () => {
    expect(scalePool(0, 'major').labels).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+']);
    // D major, C4 to E5: C# D E F# G A B C# D E
    expect(scalePool(2, 'major', 16).labels).toEqual(['B', 'C+', 'D', 'E', 'F', 'G', 'A', 'B+', 'C++', 'D+']);
  });
});

describe('hiddenScaleTune steps', () => {
  it('gives the scale\'s seven notes, and every tune note is one of them', () => {
    for (let i = 0; i < 50; i++) {
      const t = hiddenScaleTune(6);
      expect(t.steps).toHaveLength(7);
      const semis = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
      t.names.forEach(n => expect(t.steps).toContain(semis[n.replace(/[+-]/g, '')]));
    }
  });
});
