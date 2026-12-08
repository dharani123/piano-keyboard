// The voices the Voice panel offers (the user, 2026-12-07: sampled instruments only, picked from
// two dropdowns, a sound set and an instrument; the synthesised voices left the panel but stay in
// instruments.js, where lessons and the tanpura can still use them).
import { instrumentById } from './instruments.js';
import { SOUNDFONT_SETS, SOUNDFONT_INSTRUMENTS, GM_FAMILIES } from './soundfonts.js';

export const VOICE_SETS = [
  // Splendid first and the default: the user's favourite (2026-12-07)
  { id: 'Splendid', name: 'Splendid Grand', instruments: [instrumentById.splendid] },
  { id: 'Salamander', name: 'Salamander Grand', instruments: [instrumentById.salamander] },
  { id: 'Upright', name: 'Upright Piano KW', instruments: [instrumentById.upright] },
  ...SOUNDFONT_SETS.map(set => ({ ...set, instruments: SOUNDFONT_INSTRUMENTS.filter(i => i.set === set.id) })),
];
export const DEFAULT_VOICE = 'splendid';
export const voiceById = Object.fromEntries(VOICE_SETS.flatMap(s => s.instruments.map(i => [i.id, i])));
export const setOfVoice = id => VOICE_SETS.find(s => s.instruments.some(i => i.id === id)) ?? VOICE_SETS[0];

// A set's instruments in their General MIDI families, for the dropdown's groups
export const familiesOf = set => [...GM_FAMILIES, undefined]
  .map(family => ({ family, instruments: set.instruments.filter(i => i.family === family) }))
  .filter(g => g.instruments.length);
