import { describe, it, expect } from 'vitest';
import { pickSample, sampleUrl } from './samples.js';

const NOTES = [{ file: 'C4', midi: 60, tune: -6 }, { file: 'D#4', midi: 63, tune: -3 }, { file: 'F#4', midi: 66, tune: 0 }];
const freq = midi => 440 * 2 ** ((midi - 69) / 12);

describe('recorded-note voices', () => {
  it('plays the nearest recorded note, moved by the gap plus its tuning', () => {
    expect(pickSample(freq(60), NOTES).note.file).toBe('C4');
    expect(pickSample(freq(60), NOTES).cents).toBeCloseTo(-6);
    expect(pickSample(freq(61), NOTES).cents).toBeCloseTo(94);
    expect(pickSample(freq(62), NOTES).note.file).toBe('D#4');
    expect(pickSample(freq(62), NOTES).cents).toBeCloseTo(-103);
    expect(pickSample(freq(72), NOTES).note.file).toBe('F#4'); // past the last one, the last one
  });

  it('names the file without a #', () => {
    expect(sampleUrl({ base: '/s/', velocity: 8 }, NOTES[1])).toBe('/s/Ds4v8.ogg');
    expect(sampleUrl({ base: '/f/' }, { file: 'Db4', midi: 61 })).toBe('/f/Db4.mp3');
    expect(sampleUrl({ base: '/u/', suffix: 'vL', ext: 'flac' }, NOTES[1])).toBe('/u/Ds4vL.flac');
  });
});
