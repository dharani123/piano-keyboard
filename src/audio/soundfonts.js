// The sampled instruments of midi-js-soundfonts (github.com/gleitz/midi-js-soundfonts, the
// user, 2026-12-07): three sets of the 128 General MIDI instruments and a tabla set, every key
// A0 to C8 recorded as its own MP3. They live in piano_samples/midi-js-soundfonts/ (git-ignored;
// a sparse checkout of the repo's <set>/<instrument>-mp3/ folders) and are the voices of the
// Voice panel's dropdowns, with the Salamander Piano. No Web Audio here (see samples.js, engine.js).
// Licences: FluidR3 GM CC BY 3.0; MusyngKite and FatBoy CC BY-SA 3.0; the repo itself MIT.

export const SOUNDFONT_SETS = [
  { id: 'FluidR3_GM', name: 'FluidR3 GM' },
  { id: 'MusyngKite', name: 'Musyng Kite' },
  { id: 'FatBoy', name: 'FatBoy' },
  { id: 'Tabla', name: 'Tabla' },
];

// General MIDI programs 1 to 128, as the repo names their folders, eight to a family
export const GM_NAMES = [
  'acoustic_grand_piano', 'bright_acoustic_piano', 'electric_grand_piano', 'honkytonk_piano', 'electric_piano_1', 'electric_piano_2', 'harpsichord', 'clavinet',
  'celesta', 'glockenspiel', 'music_box', 'vibraphone', 'marimba', 'xylophone', 'tubular_bells', 'dulcimer',
  'drawbar_organ', 'percussive_organ', 'rock_organ', 'church_organ', 'reed_organ', 'accordion', 'harmonica', 'tango_accordion',
  'acoustic_guitar_nylon', 'acoustic_guitar_steel', 'electric_guitar_jazz', 'electric_guitar_clean', 'electric_guitar_muted', 'overdriven_guitar', 'distortion_guitar', 'guitar_harmonics',
  'acoustic_bass', 'electric_bass_finger', 'electric_bass_pick', 'fretless_bass', 'slap_bass_1', 'slap_bass_2', 'synth_bass_1', 'synth_bass_2',
  'violin', 'viola', 'cello', 'contrabass', 'tremolo_strings', 'pizzicato_strings', 'orchestral_harp', 'timpani',
  'string_ensemble_1', 'string_ensemble_2', 'synth_strings_1', 'synth_strings_2', 'choir_aahs', 'voice_oohs', 'synth_choir', 'orchestra_hit',
  'trumpet', 'trombone', 'tuba', 'muted_trumpet', 'french_horn', 'brass_section', 'synth_brass_1', 'synth_brass_2',
  'soprano_sax', 'alto_sax', 'tenor_sax', 'baritone_sax', 'oboe', 'english_horn', 'bassoon', 'clarinet',
  'piccolo', 'flute', 'recorder', 'pan_flute', 'blown_bottle', 'shakuhachi', 'whistle', 'ocarina',
  'lead_1_square', 'lead_2_sawtooth', 'lead_3_calliope', 'lead_4_chiff', 'lead_5_charang', 'lead_6_voice', 'lead_7_fifths', 'lead_8_bass__lead',
  'pad_1_new_age', 'pad_2_warm', 'pad_3_polysynth', 'pad_4_choir', 'pad_5_bowed', 'pad_6_metallic', 'pad_7_halo', 'pad_8_sweep',
  'fx_1_rain', 'fx_2_soundtrack', 'fx_3_crystal', 'fx_4_atmosphere', 'fx_5_brightness', 'fx_6_goblins', 'fx_7_echoes', 'fx_8_scifi',
  'sitar', 'banjo', 'shamisen', 'koto', 'kalimba', 'bagpipe', 'fiddle', 'shanai',
  'tinkle_bell', 'agogo', 'steel_drums', 'woodblock', 'taiko_drum', 'melodic_tom', 'synth_drum', 'reverse_cymbal',
  'guitar_fret_noise', 'breath_noise', 'seashore', 'bird_tweet', 'telephone_ring', 'helicopter', 'applause', 'gunshot',
];
export const GM_FAMILIES = ['Piano', 'Chromatic Percussion', 'Organ', 'Guitar', 'Bass', 'Strings', 'Ensemble', 'Brass',
  'Reed', 'Pipe', 'Synth Lead', 'Synth Pad', 'Synth Effects', 'Ethnic', 'Percussive', 'Sound Effects'];

// 'acoustic_guitar_nylon' → 'Acoustic Guitar Nylon'; a few names read better spelled out
const SPELLED = { honkytonk_piano: 'Honky-tonk Piano', fx_1_rain: 'FX 1 Rain', fx_2_soundtrack: 'FX 2 Soundtrack',
  fx_3_crystal: 'FX 3 Crystal', fx_4_atmosphere: 'FX 4 Atmosphere', fx_5_brightness: 'FX 5 Brightness',
  fx_6_goblins: 'FX 6 Goblins', fx_7_echoes: 'FX 7 Echoes', fx_8_scifi: 'FX 8 Sci-fi', lead_8_bass__lead: 'Lead 8 Bass + Lead' };
export const prettyName = name => SPELLED[name] ?? name.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

// Every key A0 (midi 21) to C8 (108), named as the files are: flats, 'Db4'
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const ALL_KEYS = Array.from({ length: 88 }, (_, i) => {
  const midi = 21 + i;
  return { file: `${FLATS[midi % 12]}${Math.floor(midi / 12) - 1}`, midi };
});

const BASE = '/piano_samples/midi-js-soundfonts';
const instrument = (set, name, family) => ({
  id: `${set.id}/${name}`,
  name: set.id === 'Tabla' ? 'Tabla' : prettyName(name),
  set: set.id,
  family,
  sampled: { base: `${BASE}/${set.id}/${name}-mp3/`, notes: ALL_KEYS, release: 0.3, gain: 1.6 },
});

// The tabla set has one instrument (filed as synth_drum); its strokes are on C4 to E6
export const SOUNDFONT_INSTRUMENTS = SOUNDFONT_SETS.flatMap(set => (set.id === 'Tabla'
  ? [instrument(set, 'synth_drum', 'Ethnic')]
  : GM_NAMES.map((name, i) => instrument(set, name, GM_FAMILIES[Math.floor(i / 8)]))));
