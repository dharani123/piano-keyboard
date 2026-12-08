import { describe, it, expect } from 'vitest';
import { VOICE_SETS, voiceById, setOfVoice, familiesOf, DEFAULT_VOICE } from './voices.js';
import { SOUNDFONT_INSTRUMENTS, ALL_KEYS } from './soundfonts.js';

describe('voices', () => {
  it('offers Salamander and the three General MIDI sets of 128 and the tabla', () => {
    expect(VOICE_SETS.map(s => [s.name, s.instruments.length])).toEqual([
      ['Splendid Grand', 1], ['Salamander Grand', 1], ['Upright Piano KW', 1], ['FluidR3 GM', 128], ['Musyng Kite', 128], ['FatBoy', 128], ['Tabla', 1],
    ]);
    expect(Object.keys(voiceById)).toHaveLength(388);
    expect(voiceById[DEFAULT_VOICE].name).toBe('Splendid Grand Piano');
  });

  it('files each instrument under its set and family, every key A0 to C8', () => {
    const violin = voiceById['MusyngKite/violin'];
    expect(violin).toMatchObject({ name: 'Violin', family: 'Strings' });
    expect(violin.sampled.base).toBe('/piano_samples/midi-js-soundfonts/MusyngKite/violin-mp3/');
    expect(setOfVoice('MusyngKite/violin').id).toBe('MusyngKite');
    expect(familiesOf(setOfVoice('FatBoy/sitar')).map(g => g.instruments.length)).toEqual(Array(16).fill(8));
    expect(ALL_KEYS.map(k => k.file).slice(0, 4)).toEqual(['A0', 'Bb0', 'B0', 'C1']);
    expect(SOUNDFONT_INSTRUMENTS.every(i => i.sampled.notes === ALL_KEYS)).toBe(true);
  });
});
