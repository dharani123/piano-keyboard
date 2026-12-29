// Each instrument is pure data that engine.js turns into Web Audio nodes.
//
// partials: oscillators stacked on the note's frequency
//   ratio  – multiple of the fundamental
//   gain   – relative loudness
//   type   – oscillator waveform (default 'sine')
//   detune – cents, for chorus-y thickness
//   fade   – seconds for this partial alone to die away (bell / tine attack)
// env: attack, decay (seconds to reach sustain level), sustain (0..1 of peak),
//      tail (if set, the note fades out over this many seconds even while held,
//      like a real piano string), release (seconds after key up)
// filter: low-pass cutoff as a multiple of the note frequency, sweeping from
//         `from` to `to` over `time` seconds
// pluck: render the note as a plucked string instead (see pluck.js for the
//        options); it fades by itself, so env only needs attack and release
// veena: like pluck, but rendered by veenaSamples (jawari, side strings, kudam)
// body: peaking boost { freq, gain } (Hz, dB) for the instrument's wooden body,
//       or a list of them for several resonances
// space: extra send (0..1) into the long dream reverb, on top of the Reverb knob
// drive: soft-clipping fuzz amount (1 = clean-ish, higher = buzzier)
// glide: seconds to slide from the previous note's pitch (only right after one)
// phaser: slowly sweeping notches (rate Hz, depth 0..1) for psych-rock swirl
// settle: a plucked note starts `cents` sharp and relaxes to pitch (time constant, seconds)
// sampled: play recorded notes (samples.js) { base, suffix, ext, notes: [{ file, midi, tune, release }],
//          release, gain, cutThump, softenThump }; the partials and env stand in until the files have
//          loaded. cutThump (the user, 2026-12-29: "thumping sound"; FluidR3's pianos and the filtered
//          Splendid) cuts the key's knock, below the note's own pitch; softenThump only turns it down,
//          by this many dB (the half filtered Splendid: 8, about half of what cutThump takes off)

export const INSTRUMENTS = [
  {
    id: 'piano',
    name: 'Grand Piano',
    partials: [
      { ratio: 1, gain: 1 },
      { ratio: 2, gain: 0.45 },
      { ratio: 3, gain: 0.2 },
      { ratio: 4, gain: 0.1 },
      { ratio: 5, gain: 0.05 },
    ],
    env: { attack: 0.005, decay: 0.4, sustain: 0.35, tail: 3.5, release: 0.25 },
    filter: { from: 8, to: 1.5, time: 1.5, q: 0.7 },
  },
  {
    // Splendid Grand Piano (the user, 2026-12-07): a Steinway sampled by Akai and released into the
    // public domain, mapped by kinwie (github.com/sfzinstruments/SplendidGrandPiano). Its MP layer
    // (velocity 68 to 84 of its four), 62 notes; the repo's file names are an octave low (its
    // "Mp C4" is middle C's octave above, midi 72), so the copies in piano_samples/splendid/ are
    // named by the SFZ's pitch_keycenter (D# → Ds). A key up lets go over 0.7 s (its Release
    // control's start) plus each note's own extra; from G6 up the strings have no dampers (10 s).
    // No partials of its own: until the files are in, the Grand Piano's stand in.
    id: 'splendid',
    name: 'Splendid Grand Piano',
    sampled: {
      base: '/piano_samples/splendid/',
      suffix: 'mp',
      ext: 'flac',
      release: 0.7,
      gain: 0.55, // its notes peak at full scale
      // [file (its true pitch), midi, extra release (s)]
      notes: [
        ['B0', 23, 0.6], ['D#1', 27, 0.5], ['F1', 29, 0.4], ['G1', 31, 0.3], ['A1', 33, 0.2], ['B1', 35, 0.1],
        ['C#2', 37], ['D2', 38], ['E2', 40], ['F2', 41], ['G2', 43], ['A2', 45], ['B2', 47],
        ['C3', 48], ['D3', 50], ['E3', 52], ['F3', 53], ['G3', 55], ['G#3', 56], ['A3', 57], ['A#3', 58], ['B3', 59],
        ['C4', 60], ['D4', 62], ['E4', 64], ['F4', 65], ['G4', 67], ['A4', 69], ['B4', 71],
        ['C5', 72], ['D5', 74], ['E5', 76], ['F5', 77], ['G5', 79], ['G#5', 80], ['A5', 81], ['A#5', 82], ['B5', 83],
        ['C#6', 85, 0.1], ['D6', 86, 0.2], ['D#6', 87, 0.3], ['E6', 88, 0.4], ['F6', 89, 0.5], ['F#6', 90, 0.6],
        ['G6', 91, 10], ['G#6', 92, 10], ['A6', 93, 10], ['A#6', 94, 10], ['B6', 95, 10], ['C7', 96, 10], ['C#7', 97, 10],
        ['D7', 98, 10], ['D#7', 99, 10], ['E7', 100, 10], ['F7', 101, 10], ['F#7', 102, 10], ['G7', 103, 10],
        ['G#7', 104, 10], ['A7', 105, 10], ['A#7', 106, 10], ['B7', 107, 10], ['C8', 108, 10],
      ].map(([file, midi, extra]) => ({ file, midi, ...(extra && { release: extra >= 10 ? extra : 0.7 + extra }) })),
    },
  },
  {
    // Dream pop keys: a washed-out, chorused electric piano with a slow
    // tremolo and a little tape wobble, floating in a long reverb
    id: 'dreamkeys',
    name: 'Dream Keys',
    partials: [
      { ratio: 1, gain: 0.7, detune: -7 },
      { ratio: 1, gain: 0.7, detune: 7 },
      { ratio: 2, gain: 0.12, type: 'triangle' },
      { ratio: 7, gain: 0.05, fade: 0.25 },
    ],
    env: { attack: 0.008, decay: 1.5, sustain: 0.5, tail: 7, release: 1.4 },
    filter: { from: 5, to: 2.2, time: 1.2, q: 0.6 },
    tremolo: { rate: 3.2, depth: 0.25 },
    vibrato: { rate: 0.6, depth: 5 },
    space: 0.6,
  },
  {
    id: 'synth',
    name: 'Synth Lead',
    partials: [
      { ratio: 1, gain: 1, type: 'sawtooth' },
      { ratio: 1, gain: 0.6, type: 'sawtooth', detune: 8 },
    ],
    env: { attack: 0.01, decay: 0.3, sustain: 0.6, release: 0.2 },
    filter: { from: 10, to: 3, time: 0.4, q: 6 },
  },
  {
    id: 'strings',
    name: 'Strings',
    partials: [
      { ratio: 1, gain: 0.5, type: 'sawtooth', detune: -10 },
      { ratio: 1, gain: 0.5, type: 'sawtooth' },
      { ratio: 1, gain: 0.5, type: 'sawtooth', detune: 10 },
    ],
    env: { attack: 0.35, decay: 0.5, sustain: 0.85, release: 0.6 },
    filter: { from: 4, to: 4, time: 0.1, q: 1 },
    vibrato: { rate: 5, depth: 8 },
  },
  {
    // Dream pop synth: a glossy, chorused 80s-style poly synth with a soft
    // attack, a sub octave and a slow drift, also bathed in reverb
    id: 'hazesynth',
    name: 'Haze Synth',
    partials: [
      { ratio: 1, gain: 0.45, type: 'sawtooth', detune: -12 },
      { ratio: 1, gain: 0.45, type: 'sawtooth', detune: 12 },
      { ratio: 0.5, gain: 0.4, type: 'triangle' },
    ],
    env: { attack: 0.06, decay: 0.8, sustain: 0.7, release: 1.6 },
    filter: { from: 5, to: 2.2, time: 0.9, q: 1.5 },
    vibrato: { rate: 0.45, depth: 6 },
    space: 0.7,
  },
  {
    // Psych rock fuzz lead: square + saw driven into a soft clipper, warm
    // and buzzy, with a little vibrato so held notes sing
    id: 'fuzzlead',
    name: 'Fuzz Lead',
    partials: [
      { ratio: 1, gain: 0.6, type: 'square' },
      { ratio: 1, gain: 0.5, type: 'sawtooth', detune: 6 },
    ],
    env: { attack: 0.01, decay: 0.4, sustain: 0.75, release: 0.35 },
    filter: { from: 6, to: 3.5, time: 0.6, q: 1 },
    drive: 6,
    vibrato: { rate: 5.2, depth: 6 },
    space: 0.3,
  },
  {
    // Psych keys: a chorused electric piano swirling through a slow phaser
    id: 'phaserkeys',
    name: 'Phaser Keys',
    partials: [
      { ratio: 1, gain: 0.6, detune: -5 },
      { ratio: 1, gain: 0.6, detune: 5 },
      { ratio: 2, gain: 0.15, type: 'triangle' },
      { ratio: 14, gain: 0.08, fade: 0.1 },
    ],
    env: { attack: 0.004, decay: 1, sustain: 0.45, tail: 5, release: 0.6 },
    filter: { from: 6, to: 3, time: 1, q: 0.7 },
    phaser: { rate: 0.35, depth: 0.8 },
    space: 0.35,
  },
  {
    // Gliding mono-synth lead: each note slides up or down from the last one
    // you played (if it was recent), the woozy psych-pop synth line sound
    id: 'glidelead',
    name: 'Glide Lead',
    partials: [
      { ratio: 1, gain: 0.7, type: 'sawtooth' },
      { ratio: 1, gain: 0.4, type: 'triangle', detune: -8 },
      { ratio: 0.5, gain: 0.3, type: 'sine' },
    ],
    env: { attack: 0.02, decay: 0.5, sustain: 0.7, release: 0.5 },
    filter: { from: 5, to: 2.5, time: 0.5, q: 3 },
    glide: 0.12,
    space: 0.5,
  },
  {
    // A huge, slow chorus pad that opens up as you hold it, with a lazy phaser
    id: 'choruspad',
    name: 'Chorus Pad',
    partials: [
      { ratio: 1, gain: 0.5, type: 'sawtooth', detune: -15 },
      { ratio: 1, gain: 0.5, type: 'sawtooth', detune: 15 },
      { ratio: 2, gain: 0.2, type: 'sawtooth', detune: 5 },
    ],
    env: { attack: 0.5, decay: 1, sustain: 0.85, release: 2.5 },
    filter: { from: 2, to: 3.5, time: 2, q: 2 },
    vibrato: { rate: 0.3, depth: 4 },
    phaser: { rate: 0.15, depth: 0.6 },
    space: 0.8,
  },
  {
    // Saraswati veena: steel string plucked with the fingernail near the
    // bridge, the jawari's living buzz, Sa–Pa–Sa side strings humming along
    // and the warm, woody boom of the jackfruit-wood kudam
    id: 'veena',
    name: 'Veena',
    veena: {
      // tuned against the Tere Bina recording: plucked further from the
      // bridge with a softer nail, so the fundamental leads and the jawari
      // buzz gives an even halo above it that keeps ringing
      seconds: 8, ring: 9, position: 0.22, softness: 0.5, spread: 1.2,
      brightness: 0.6, buzz: 0.9, nail: 0.05,
      sympathetic: [130.81, 196, 261.63], coupling: 0.002,
      body: [
        { freq: 105, q: 6, gain: 3 },
        { freq: 215, q: 9, gain: 2.5 },
        { freq: 390, q: 10, gain: 1.6 },
        { freq: 620, q: 12, gain: 1 },
        { freq: 1150, q: 8, gain: 0.6 },
        { freq: 2600, q: 4, gain: 0.3 },
      ],
      bodyMix: 0.5,
    },
    env: { attack: 0.008, release: 1.5 },
    filter: { from: 14, to: 6, time: 3, q: 0.5 },
    settle: { cents: 8, time: 0.08 },
    // meend: a note played soon after another, close by, slides in from it
    glide: 0.07, glideRange: 5, glideWithin: 0.8,
    space: 0.15,
  },
  {
    // Steel-string acoustic guitar: picked a hand's width from the bridge,
    // two strings planes for shimmer, no buzz, and a hollow spruce body with
    // its air resonance (~100 Hz) and top-plate thump (~210 Hz)
    id: 'guitar',
    name: 'Guitar',
    pluck: { seconds: 6, ring: 5, position: 0.2, softness: 0.45, jawari: 0, spread: 1 },
    body: [
      { freq: 100, gain: 4, q: 1.2 },
      { freq: 210, gain: 3, q: 1.5 },
      { freq: 2800, gain: 2, q: 0.8 },
    ],
    env: { attack: 0.002, release: 0.35 },
    filter: { from: 12, to: 4, time: 2, q: 0.5 },
    settle: { cents: 4, time: 0.05 },
    space: 0.1,
  },
];

// Splendid in three versions (the user, 2026-12-29): as recorded (the default), its key thump half
// filtered, and filtered; the same files, so nothing more to load
const splendid = INSTRUMENTS.find(i => i.id === 'splendid');
INSTRUMENTS.push(
  { ...splendid, id: 'splendidHalf', name: `${splendid.name} (half filtered)`, sampled: { ...splendid.sampled, softenThump: 8 } },
  { ...splendid, id: 'splendidFiltered', name: `${splendid.name} (filtered)`, sampled: { ...splendid.sampled, cutThump: true } },
);

export const instrumentById = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));
