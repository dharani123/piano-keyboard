import { describe, it, expect } from 'vitest';
import { SCALES } from '../scales/curriculum.js';
import { playable } from '../data/keymap.js';
import { makeMelody, rowPool, changeRhythm, changeOrder, changeBoth, toEvents, MIN_NOTES, MAX_NOTES } from './melody.js';
import { toStaffRows } from '../record/transcribe.js';

const sorted = a => [...a].sort((x, y) => x - y).join();

describe('improv melodies', () => {
  it('makes tunes of every size in every scale, inside the scale, in four bars', () => {
    for (const scale of SCALES) {
      for (let n = MIN_NOTES; n <= MAX_NOTES; n++) {
        const m = makeMelody(scale, n);
        expect(m.pitches).toHaveLength(n);
        expect(m.starts).toHaveLength(n);
        const inScale = new Set(scale.pitches.map(p => ((p % 12) + 12) % 12));
        expect(m.pitches.every(p => inScale.has(((p % 12) + 12) % 12) && playable(scale.shift).has(p))).toBe(true);
        expect(m.starts.at(-1)).toBeLessThan(16);
        expect(toStaffRows(toEvents(m)).length).toBeGreaterThan(0);
      }
    }
  });
  it('uses every key of the scale on the row, with notes both sides of a Sa in every scale (the user, 2026-12-23)', () => {
    for (const scale of SCALES) {
      const { pitches, labels } = rowPool(scale);
      scale.pitches.forEach(p => expect(pitches).toContain(p));
      expect(new Set(labels).size).toBe(pitches.length);
      expect(labels[pitches.indexOf(scale.pitches[0])]).toBe('C');
      expect(labels[pitches.indexOf(scale.pitches[7])]).toBe('C+');
      expect(labels.some((l, i) => /^C[+-]*$/.test(l) && i > 0 && i < labels.length - 1), scale.name).toBe(true);
      const used = new Set(Array.from({ length: 300 }, () => makeMelody(scale, 8).pitches).flat());
      expect([...used].sort((a, b) => a - b)).toEqual(pitches);
    }
  });
  it('change rhythm keeps the notes and their order', () => {
    for (let k = 0; k < 50; k++) {
      const m = makeMelody(SCALES[k % 24], 6);
      const r = changeRhythm(m);
      expect(r.pitches).toEqual(m.pitches);
      expect(r.starts).toHaveLength(6);
    }
  });
  it('change order keeps the notes and the rhythm', () => {
    for (let k = 0; k < 50; k++) {
      const m = makeMelody(SCALES[k % 24], 6);
      const o = changeOrder(m);
      expect(o.starts).toEqual(m.starts);
      expect(sorted(o.pitches)).toBe(sorted(m.pitches));
      const b = changeBoth(m);
      expect(sorted(b.pitches)).toBe(sorted(m.pitches));
    }
  });
  it('events run back to back and the last note is 1 to 2 beats', () => {
    const e = toEvents({ pitches: [0, 2, -1], starts: [0, 1, 6] });
    expect(e.map(x => x.beats)).toEqual([1, 5, 2]);
    expect(e[2].notes).toEqual([{ semitone: 11, oct: -1 }]);
  });
});
