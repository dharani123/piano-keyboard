import { describe, it, expect } from 'vitest';
import { VIDEO, REEL, songRange, MAX_WIDTH, MAX_HEIGHT, WHITE_KEY_RATIO, keyboard, layoutRange, midiOf, noteLetter, FALL_SECONDS } from './layout.js';
import { SONG_LIBRARY } from '../songs/library.js';
import { createPlay } from '../songs/player.js';

describe('video layout', () => {
  it('shows the same keys as the app: B3 to high F in the default layout', () => {
    expect(layoutRange(0, 4)).toEqual({ lo: 59, hi: 77 });
  });

  it('draws keys in true proportions, centred, within the size limits', () => {
    const { keys, left, width, top, height } = keyboard(59, 77);
    const white = keys.get(60);
    expect(height / white.width).toBeCloseTo(WHITE_KEY_RATIO, 1);
    expect(height).toBeLessThanOrEqual(MAX_HEIGHT);
    expect(width).toBeLessThanOrEqual(MAX_WIDTH + 0.01);
    expect(left).toBeCloseTo((VIDEO.width - width) / 2);
    expect(top + height).toBe(VIDEO.height);
    expect(keys.get(59).x).toBeCloseTo(left);
    expect(keys.get(61).black).toBe(true);
    expect(keys.get(61).x).toBeGreaterThan(keys.get(60).x);
    expect(keys.get(61).x).toBeLessThan(keys.get(62).x);
  });

  it('starts and ends on white keys', () => {
    const { keys } = keyboard(61, 70);
    expect(keys.has(60)).toBe(true);
    expect(keys.has(71)).toBe(true);
  });

  it('has a key for every note of every decoded song', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      const { notes } = createPlay(song, { mode: 'listen', baseOctave: 4, secondsPerBeat: 0.5 });
      const { lo, hi } = layoutRange(song.layout ?? 0, 4);
      const { keys } = keyboard(lo, hi);
      for (const n of notes) expect(keys.has(midiOf(n.semitone, n.octave - n.up)), song.title).toBe(true); // its key
    }
  });

  it('keeps the letter full size when it fits and shrinks it on short notes', () => {
    expect(noteLetter(60, 30)).toEqual({ size: 30, up: 10 });
    expect(noteLetter(36, 30).size).toBe(30); // centred, a sixteenth in Manam Theme
    expect(noteLetter(20, 30).size).toBe(18);
    expect(noteLetter(8, 30)).toBeNull();
  });

  it('has a letter on every note of every decoded song at full speed', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      const { lo, hi } = layoutRange(song.layout ?? 0, 4);
      const piano = keyboard(lo, hi);
      const s = piano.keys.get([...piano.keys.keys()].find(m => !piano.keys.get(m).black)).width / 72;
      for (const e of song.events) {
        const height = e.beats * (60 / song.bpm) * (piano.top / FALL_SECONDS) - 4;
        expect(noteLetter(height, Math.round(14 * s)), song.title).not.toBeNull();
      }
    }
  });

  it('fits a reel: portrait, the piano above Instagram\'s caption area, every note on a key', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      const { notes } = createPlay(song, { mode: 'listen', baseOctave: 4, secondsPerBeat: 0.5 });
      const midis = notes.map(n => midiOf(n.semitone, n.octave));
      const { lo, hi } = songRange(midis);
      const piano = keyboard(lo, hi, REEL);
      for (const m of midis) expect(piano.keys.has(m), song.title).toBe(true);
      expect(piano.left).toBeGreaterThanOrEqual(0);
      expect(piano.left + piano.width).toBeLessThanOrEqual(REEL.width);
      expect(piano.top + piano.height).toBe(REEL.height - REEL.bottom);
    }
  });
});
