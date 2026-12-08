import { describe, it, expect } from 'vitest';
import { parseSong } from './parse.js';

describe('octave key marker', () => {
  it('x moves the notes after it an octave up on the same keys, z back', () => {
    const { events } = parseSong('C | x C D | z E');
    expect(events.map(e => [e.notes[0].oct, e.notes[0].up])).toEqual([[0, 0], [1, 1], [1, 1], [0, 0]]);
  });
});
