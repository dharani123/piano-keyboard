import { describe, it, expect } from 'vitest';
import { shiftSong, shiftedScale, nextShift, shiftToWhite } from './shift.js';
import { SONG_LIBRARY, songFromLibrary } from './library.js';
import { playable } from '../data/keymap.js';

const pitches = s => s.events.flatMap(e => e.notes.map(n => n.semitone + 12 * (n.oct - n.up))); // on the keys

describe('shiftedScale', () => {
  it('moves the scale name, spelled as the Scales tab spells it', () => {
    expect(shiftedScale('E♭ major', 1)).toBe('E major');
    expect(shiftedScale('F♯ minor', 2)).toBe('G♯ minor');
    expect(shiftedScale('B major', 1)).toBe('C major');
    expect(shiftedScale('A minor', 1)).toBe('A♯ minor');
    expect(shiftedScale('C major', 0)).toBe('C major');
    expect(shiftedScale('B♭ major', 0)).toBe('A♯ major'); // flat names in, sharp names out
  });
});

describe('shiftSong', () => {
  it('a shift of 0 is the song itself', () => {
    const s = songFromLibrary['tere-bina'];
    expect(shiftSong(s, 0)).toBe(s);
  });

  it('moves every note by the same amount and keeps the timing', () => {
    const s = songFromLibrary['oye-piano-bgm'];
    const moved = shiftSong(s, 2);
    expect([2, -10]).toContain(moved.saShift);
    expect(pitches(moved)).toEqual(pitches(s).map(p => p + moved.saShift));
    expect(moved.events.map(e => [e.beat, e.beats])).toEqual(s.events.map(e => [e.beat, e.beats]));
    expect(moved.events[1].notes[0].name).toBe(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][moved.events[1].notes[0].semitone]);
  });

  it('gives null when no layout holds the moved song', () => {
    const s = songFromLibrary['tere-bina'];
    expect(shiftSong(s, 1)).toBeNull();
    expect(shiftSong(s, 2)).toBeNull();
  });

  it('every decoded song at every Sa either fits its layout or is null', () => {
    for (const s of SONG_LIBRARY.filter(x => x.decoded)) {
      for (let k = 1; k < 12; k++) {
        const moved = shiftSong(s, k);
        if (!moved) continue;
        const keys = playable(moved.layout);
        pitches(moved).forEach(p => expect(keys.has(p), `${s.id} +${k}`).toBe(true));
      }
    }
  });
});

describe('nextShift', () => {
  it('steps one semitone, wraps around and skips a Sa that does not fit', () => {
    const tere = songFromLibrary['tere-bina'];
    expect(nextShift(tere, 0, 1)).toBe(3);
    expect(nextShift(tere, 3, -1)).toBe(0);
    expect(nextShift(tere, 0, -1)).toBe(11);
    expect(nextShift(songFromLibrary['oye-piano-bgm'], 11, 1)).toBe(0);
  });
});

describe('shiftToWhite', () => {
  it('moves a major song to C major and a minor song to A minor', () => {
    expect(shiftedScale('B major', shiftToWhite('B major'))).toBe('C major');
    expect(shiftedScale('E♭ major', shiftToWhite('E♭ major'))).toBe('C major');
    expect(shiftedScale('F minor', shiftToWhite('F minor'))).toBe('A minor');
    expect(shiftToWhite('C major')).toBe(0);
    expect(shiftToWhite('A minor')).toBe(0);
  });
});
