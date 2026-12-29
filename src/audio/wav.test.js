import { describe, it, expect } from 'vitest';
import { encodeWav } from './wav.js';

describe('encodeWav', () => {
  const view = new DataView(encodeWav([new Float32Array([0, 1, -2]), new Float32Array([0.5, -1, 0])], 48000));
  const text = (at, n) => String.fromCharCode(...new Uint8Array(view.buffer, at, n));

  it('writes a header that gives the exact length', () => {
    expect([text(0, 4), text(8, 8), text(36, 4)]).toEqual(['RIFF', 'WAVEfmt ', 'data']);
    expect(view.getUint16(22, true)).toBe(2);
    expect(view.getUint32(24, true)).toBe(48000);
    expect(view.getUint32(28, true)).toBe(48000 * 4);
    expect(view.getUint32(40, true)).toBe(12);
    expect(view.byteLength).toBe(56);
  });

  it('interleaves the channels and clips what is too loud', () => {
    const samples = Array.from({ length: 6 }, (_, i) => view.getInt16(44 + i * 2, true));
    expect(samples).toEqual([0, 16384, 32767, -32767, -32767, 0]);
  });
});
