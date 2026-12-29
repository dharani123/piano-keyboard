import { describe, it, expect } from 'vitest';
import { quantize, toPattern, toStaffRows, barLines } from './transcribe.js';
import { parseSong } from '../songs/parse.js';

const C = 0, D = 2, E = 4, A = 9, B = 11;
const note = (semitone, start, end, oct = 0) => ({ semitone, oct, start, end });

describe('quantize', () => {
  it('snaps to eighths, cuts a note where the next starts, and groups chords', () => {
    const ev = quantize([note(A, 0.05, 0.4), note(E, 0.52, 2.2, 1), note(A, 1.48, 3.1), note(C, 3.02, 3.9), note(E, 2.98, 3.9)]);
    expect(ev).toEqual([
      { start: 0, beats: 0.5, notes: [{ semitone: A, oct: 0 }] },
      { start: 0.5, beats: 1, notes: [{ semitone: E, oct: 1 }] },
      { start: 1.5, beats: 1.5, notes: [{ semitone: A, oct: 0 }] },
      { start: 3, beats: 1, notes: [{ semitone: C, oct: 0 }, { semitone: E, oct: 0 }] },
    ]);
  });

  it('keeps quick notes that snap to the same point apart instead of making a chord', () => {
    const ev = quantize([note(A, 4.25, 4.71), note(C, 4.70, 5.16, 1), note(B, 5.10, 7.14)]);
    expect(ev.map(e => [e.start, e.beats, e.notes.length])).toEqual([[4.5, 0.5, 1], [5, 0.5, 1], [5.5, 1.5, 1]]);
  });

  it('gives a very short note at least one grid step', () => {
    expect(quantize([note(B, 1, 1.05)])[0]).toMatchObject({ start: 1, beats: 0.5 });
  });
});

describe('toPattern', () => {
  it('writes library.js syntax with rests and one bar per line', () => {
    const ev = quantize([note(A, 0, 0.5), note(E, 0.5, 1.5, 1), note(A, 2, 4), note(D, 5, 6, 1)]);
    expect(toPattern(ev)).toBe('A/0.5 E+ r/0.5 A/2 |\nr D+ r/2');
  });

  it('writes a note held over a bar line once, at full length, and parses as a song', () => {
    const ev = quantize([note(C, 3, 6), note(D, 6, 7)]);
    const p = toPattern(ev);
    expect(p).toBe('r/3 C/3 |\nD r');
    expect(parseSong(p).totalBeats).toBe(8);
  });
});

describe('toStaffRows', () => {
  it('ties a note across the bar line and labels only its first piece', () => {
    const [row] = toStaffRows(quantize([note(C, 3, 6), note(D, 6, 7)]));
    expect(row.items).toEqual([
      { r: 'h', dot: true },
      { n: 'C4', d: 'q', dot: false, tie: true, label: 'Sa', above: 'C' },
      { bar: '|' },
      { n: 'C4', d: 'h', dot: false },
      { n: 'D4', d: 'q', dot: false, label: 'Ri', above: 'D' },
      { r: 'q', dot: false },
      { bar: '|.' },
    ]);
  });

  it('beams eighth pairs on the beat and starts a new row every 4 bars', () => {
    const rows = toStaffRows(quantize([note(A, 0, 0.5), note(B, 0.5, 1), note(C, 16, 17)]));
    expect(rows).toHaveLength(2);
    expect(rows[0].items.slice(0, 2).map(i => i.beam)).toEqual(['s', 'e']);
  });
});

describe('barLines', () => {
  it('lists notes and swaras per bar, with octave marks', () => {
    expect(barLines(quantize([note(A, 0, 1), note(E, 1, 2, 1), note(C, 4, 5)]))).toEqual([
      { bar: 1, notes: "A E'", swaras: "Da Ga'" },
      { bar: 2, notes: 'C', swaras: 'Sa' },
    ]);
  });
});

describe('toStaffRows with a song\'s own bars', () => {
  it('follows 3/4 bar lengths and gives each row its start and end beat', () => {
    const ev = [{ start: 0, beats: 3, notes: [{ semitone: 1, oct: 1 }] }, { start: 3, beats: 3, notes: [{ semitone: 8, oct: 0 }] }];
    const [row] = toStaffRows(ev, { barLengths: [3, 3] });
    expect(row.items.filter(i => i.bar).length).toBe(2);
    expect(row.items[0]).toMatchObject({ n: 'C#5', d: 'h', dot: true });
    expect([row.start, row.end]).toEqual([0, 12]);
  });
});

describe('toStaffRows beams of three', () => {
  it('beams an eighth and two 16ths that fill a beat, tie and all', () => {
    const { events } = parseSong('E+/3 E+/0.5 E+/0.25 D+/0.75 E+ G/2');
    const notes = toStaffRows(events.map(e => ({ start: e.beat, beats: e.beats, notes: e.notes })))[0].items.filter(i => i.n);
    expect(notes.slice(1, 4).map(i => [i.d, i.beam])).toEqual([['e', 's'], ['s', 'm'], ['s', 'e']]);
    expect(notes[3].tie).toBe(true);
  });
});

describe('toStaffRows triplets', () => {
  const draw = (pattern, opts) => toStaffRows(parseSong(pattern).events.map(e => ({ start: e.beat, beats: e.beats, notes: e.notes })), opts)[0].items;
  const shape = i => [i.n ?? 'r', i.d ?? i.r, i.tup, i.beam];

  it('draws three thirds of a beat as three beamed eighths, not tied 16ths', () => {
    const items = draw('F/0.333 F/0.333 F#/0.334 F# G/2').slice(0, 4);
    expect(items.map(shape)).toEqual([['F4', 'e', 's', 's'], ['F4', 'e', 'm', 'm'], ['F#4', 'e', 'e', 'e'], ['F#4', 'q', undefined, undefined]]);
    expect(items.some(i => i.tie)).toBe(false);
    expect(items.slice(0, 3).reduce((sum, i) => sum + i.beats, 0)).toBeCloseTo(1);
  });

  it('draws two thirds and a third as a quarter and an eighth', () => {
    expect(draw('G/0.667 F/0.333 G/0.5 A/0.5 C/2').slice(0, 4).map(shape)).toEqual([
      ['G4', 'q', 's', undefined], ['F4', 'e', 'e', undefined], ['G4', 'e', undefined, 's'], ['A4', 'e', undefined, 'e']]);
  });

  it('counts a rest in the triplet and beams the notes after it', () => {
    expect(draw('r/0.333 D/0.333 C/0.334 C/3').slice(0, 3).map(shape)).toEqual([
      ['r', 'e', 's', undefined], ['D4', 'e', 'm', 's'], ['C4', 'e', 'e', 'e']]);
  });

  it('ties a note held on out of a triplet, when asked', () => {
    const { events } = parseSong('D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333');
    const items = toStaffRows(events.map(e => ({ start: e.beat, beats: e.beats, notes: e.notes })), { tieTriplets: true })[0].items;
    expect(items.filter(i => i.n).map(i => [i.d, i.tup, !!i.tie])).toEqual([
      ['q', 's', false], ['q', 'm', false], ['q', 'e', true], ['e', 's', false], ['q', 'e', false], ['q', 's', false], ['e', 'e', false],
    ]);
  });

  it('draws six to a beat as two 16th triplets', () => {
    expect(draw('A/0.167 B/0.167 A/0.166 G/0.333 A/0.167 C/3').slice(0, 5).map(shape)).toEqual([
      ['A4', 's', 's', 's'], ['B4', 's', 'm', 'm'], ['A4', 's', 'e', 'e'], ['G4', 'e', 's', 's'], ['A4', 's', 'e', 'e']]);
  });

  it('leaves a lone third as plain notes', () => {
    expect(draw('A/0.333 C/1 C/2.667').some(i => i.tup)).toBe(false);
  });
});
