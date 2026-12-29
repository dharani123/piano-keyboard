// The voices the Voice panel offers (the user, 2026-12-07: sampled instruments only, picked from
// two dropdowns, a sound set and an instrument; the synthesised voices left the panel but stay in
// instruments.js, where lessons and the tanpura can still use them).
import { INSTRUMENTS, instrumentById } from './instruments.js';
import { SOUNDFONT_SETS, SOUNDFONT_INSTRUMENTS, GM_FAMILIES } from './soundfonts.js';

export const VOICE_SETS = [
  // Splendid first and the default (the user's favourite; from 2026-12-07, Ours Grand Piano on 12-10, Splendid again from 12-11)
  { id: 'Splendid', name: 'Splendid Grand', instruments: [instrumentById.splendid, instrumentById.splendidHalf, instrumentById.splendidFiltered] },
  // Salamander Grand, Upright Piano KW, Headroom Piano, the Steinways, and the Musyng Kite, FatBoy, Tabla, Telugu BGM and Mass BGM sets were removed (the user, 2026-12-29)
  // Ours (the user, 2026-12-10): the synthesised voices made here (Grand Piano, Dream Keys, veena…)
  { id: 'Ours', name: 'Ours', instruments: INSTRUMENTS.filter(i => !i.sampled) },
  ...SOUNDFONT_SETS.map(set => ({ ...set, instruments: SOUNDFONT_INSTRUMENTS.filter(i => i.set === set.id) })),
];
export const DEFAULT_VOICE = 'splendid'; // Splendid Grand Piano, from 2026-12-07 but for Ours Grand Piano on 2026-12-10; as recorded (the user, 2026-12-29, after trying the filtered versions as the default)
export const voiceById = Object.fromEntries(VOICE_SETS.flatMap(s => s.instruments.map(i => [i.id, i])));
export const setOfVoice = id => VOICE_SETS.find(s => s.instruments.some(i => i.id === id)) ?? VOICE_SETS[0];

// A set's instruments in their General MIDI families, for the dropdown's groups
export const familiesOf = set => [...GM_FAMILIES, undefined]
  .map(family => ({ family, instruments: set.instruments.filter(i => i.family === family) }))
  .filter(g => g.instruments.length);
