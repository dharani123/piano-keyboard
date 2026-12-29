import { describe, it, expect } from 'vitest';
import { VOICE_SETS, voiceById, setOfVoice, familiesOf, DEFAULT_VOICE } from './voices.js';
import { SOUNDFONT_INSTRUMENTS, ALL_KEYS } from './soundfonts.js';

describe('voices', () => {
  it('offers the pianos, ours and FluidR3', () => {
    expect(VOICE_SETS.map(s => [s.name, s.instruments.length])).toEqual([
      ['Splendid Grand', 3], ['Ours', 11], ['FluidR3 GM', 128],
    ]);
    expect(Object.keys(voiceById)).toHaveLength(142);
    expect(voiceById[DEFAULT_VOICE].name).toBe('Splendid Grand Piano (filtered)');
  });

  it('cuts the key thump of the soundfont pianos and the filtered Splendid (the user, 2026-12-29)', () => {
    const cut = id => Boolean(voiceById[id].sampled.cutThump);
    expect(['splendid', 'splendidHalf', 'FluidR3_GM/violin', 'FluidR3_GM/electric_piano_1'].filter(cut)).toEqual([]);
    const pianos = ['splendidFiltered', 'FluidR3_GM/acoustic_grand_piano', 'FluidR3_GM/bright_acoustic_piano'];
    expect(pianos.filter(id => !cut(id))).toEqual([]);
    expect(['splendid', 'splendidHalf', 'splendidFiltered'].map(id => voiceById[id].sampled.softenThump)).toEqual([undefined, 8, undefined]);
  });

  it('files each instrument under its set and family, every key A0 to C8', () => {
    const violin = voiceById['FluidR3_GM/violin'];
    expect(violin).toMatchObject({ name: 'Violin', family: 'Strings' });
    expect(violin.sampled.base).toBe('/piano_samples/midi-js-soundfonts/FluidR3_GM/violin-mp3/');
    expect(setOfVoice('FluidR3_GM/violin').id).toBe('FluidR3_GM');
    expect(familiesOf(setOfVoice('FluidR3_GM/sitar')).map(g => g.instruments.length)).toEqual(Array(16).fill(8));
    expect(ALL_KEYS.map(k => k.file).slice(0, 4)).toEqual(['A0', 'Bb0', 'B0', 'C1']);
    expect(SOUNDFONT_INSTRUMENTS.every(i => i.sampled.notes === ALL_KEYS)).toBe(true);
  });
});
