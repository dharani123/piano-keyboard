import { describe, it, expect } from 'vitest';
import { songStretches, songTunes } from './songTune.js';
import { parseSong } from '../songs/parse.js';
import { EAR_LESSONS } from './curriculum.js';

const song = pattern => ({ title: 'Test (piano melody)', decoded: true, pattern, ...parseSong(pattern) });

describe('stretches of a decoded song', () => {
  it('starts on a bar or a new phrase, in the song\'s rhythm', () => {
    const got = songStretches(song('C/0.5 D/0.5 E G/2 | A G F/2'), 4);
    expect(got).toEqual([
      { pitches: [0, 2, 4, 7], beats: [0, 0.5, 1, 2] }, // bar 1
      { pitches: [7, 9, 7], beats: [0, 2, 3] }, // after the 1-beat E
      { pitches: [9, 7, 5], beats: [0, 1, 2] }, // bar 2
    ]);
  });

  it('moves by octaves to fit Sa to upper Ga, and leaves out what cannot', () => {
    expect(songStretches(song('G- A- B- G-'), 4)[0].pitches).toEqual([7, 9, 11, 7]);
    expect(songStretches(song('C G C+ G+'), 4)).toEqual([]);
  });

  it('leaves out grace notes, one note over and over, and a cut-off run', () => {
    expect(songStretches(song('C/0.125 D/0.875 E F'), 4)).toEqual([]);
    expect(songStretches(song('C C C C'), 4)).toEqual([]);
    expect(songStretches(song('C D E F/0.5 G/0.25 A/0.25'), 4)).toEqual([]);
  });
});

describe('Decoded Songs checkbox (the user, 2026-12-28)', () => {
  it('is only on Play it back in Sa to Upper Ga', () => {
    expect(EAR_LESSONS.filter(l => l.exercise.makeSongs).map(l => l.id)).toEqual([2, 4, 6, 8].map(b => `et-upga-b${b}`));
  });

  it('asks 10 playable questions, each from another song, named only for the answer', () => {
    for (const l of EAR_LESSONS.filter(x => x.exercise.makeSongs)) {
      const span = Number(l.id.match(/-b(\d+)$/)[1]);
      for (let k = 0; k < 20; k++) {
        const qs = l.exercise.makeSongs();
        expect(qs).toHaveLength(10);
        expect(new Set(qs.map(q => q.song)).size).toBe(10);
        for (const q of qs) {
          expect(q.prompt).toBe(`${q.play.length} swaras in ${span} beats. Play them back.`);
          expect(q.rhythm).toHaveLength(q.play.length);
          expect(q.swaras).toHaveLength(q.play.length);
          expect(q.rhythm.at(-1)).toBeLessThan(span);
          q.swaras.forEach(s => expect(s).toBeTruthy());
          q.play.forEach(n => {
            const p = n.semitone + 12 * n.oct;
            expect(p).toBeGreaterThanOrEqual(0);
            expect(p).toBeLessThanOrEqual(16);
          });
        }
      }
    }
  });

  it('goes round the songs again when there are too few', () => {
    expect(songTunes(4, 5, 16, Math.random, [song('C D E F')])).toHaveLength(5);
  });
});
