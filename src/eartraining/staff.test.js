import { describe, it, expect } from 'vitest';
import { answerStaff, rhythmStaff } from './staff.js';
import { parseNotes } from '../data/songs.js';

describe('answerStaff', () => {
  it('writes the swaras as quarter notes from middle C, names under, letters above', () => {
    const staff = answerStaff(parseNotes('C E C+'), ['Sa', 'Ga', 'Sa']);
    expect(staff.clef).toBe('treble');
    expect(staff.items).toEqual([
      { n: 'C4', d: 'q', label: 'Sa', above: 'C' },
      { n: 'E4', d: 'q', label: 'Ga', above: 'E' },
      { n: 'C5', d: 'q', label: 'Sa', above: 'C' },
    ]);
  });

  it('writes sharps for black keys', () => {
    expect(answerStaff(parseNotes('F#'), ['Ma♯']).items[0]).toMatchObject({ n: 'F#4', above: 'F♯' });
  });
});

describe('rhythmStaff', () => {
  it('shows the rhythm: eighths beamed, a dotted quarter, and the last note to the bar end', () => {
    const { items, time } = rhythmStaff(parseNotes('C D E F G'), ['Sa', 'Ri', 'Ga', 'Ma', 'Pa'], [0, 0.5, 1, 2.5, 3]);
    expect(time).toEqual([4, 4]);
    expect(items.map(i => i.bar ?? `${i.d}${i.dot ? '.' : ''}`)).toEqual(['e', 'e', 'q.', 'e', 'q', '|.']);
    expect(items.filter(i => i.label).map(i => i.label)).toEqual(['Sa', 'Ri', 'Ga', 'Ma', 'Pa']);
    expect(items[0].beam).toBe('s');
  });

  it('holds a last note on beat 3 for a half note', () => {
    const { items } = rhythmStaff(parseNotes('C D E'), ['Sa', 'Ri', 'Ga'], [0, 1, 2]);
    expect(items.map(i => i.bar ?? i.d)).toEqual(['q', 'q', 'h', '|.']);
  });
});
