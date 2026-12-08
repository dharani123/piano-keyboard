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
// sampled: play recorded notes (samples.js) { base, velocity, notes: [{ file, midi, tune }],
//          release, gain }; the partials and env stand in until the files have loaded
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
    // Salamander Piano (the user, 2026-12-07; it replaced Electric Piano; first called Pleasant Piano): the Salamander Grand Piano
    // (Yamaha C5, by Alexander Holm, retuned by Markus Fiedler, CC BY 3.0,
    // github.com/sfzinstruments/SalamanderGrandPiano), every third note C2 to C7 at loudness 8 of
    // 16, in piano_samples/salamander/ (git-ignored; made from the repo's FLACs, cut to 10 s).
    // Without those files it plays the partials below, matched earlier to the user's piano
    // sample (a recording of the 7G Rainbow Colony theme, F4 to F5): a nearly pure tone, the 2nd
    // harmonic about 22 dB under the fundamental, the 3rd 28, the 4th 33, little above the 6th;
    // the harmonics a little sharp, as on a real piano string; about -20 dB/s for the first half
    // second, then slower; no reverb, and a quick fade after the key comes up
    id: 'salamander',
    name: 'Salamander Piano',
    partials: [
      { ratio: 1, gain: 0.5, detune: -1.5 },
      { ratio: 1, gain: 0.5, detune: 1.5 },
      { ratio: 2.002, gain: 0.08 },
      { ratio: 3.012, gain: 0.04 },
      { ratio: 4.03, gain: 0.022 },
      { ratio: 5.065, gain: 0.008 },
      { ratio: 6.12, gain: 0.004 },
      { ratio: 7.19, gain: 0.002 },
    ],
    env: { attack: 0.005, decay: 0.5, sustain: 0.3, tail: 6, release: 0.2 },
    filter: { from: 12, to: 5, time: 1.2, q: 0.5 },
    sampled: {
      base: '/piano_samples/salamander/',
      velocity: 8, // of 16; 6 (softer) and 10 (harder) are there too
      release: 0.3, // the damper, after the key comes up
      gain: 2.5, // about as loud as Grand Piano (these notes peak near 0.2)
      // tune: the SFZ's retuned cents for each recorded note (Data/tune_ret.txt)
      notes: [
        ['C2', 36, -9], ['D#2', 39, -11], ['F#2', 42, -7], ['A2', 45, -4],
        ['C3', 48, 0], ['D#3', 51, -6], ['F#3', 54, -3], ['A3', 57, -3],
        ['C4', 60, -6], ['D#4', 63, -3], ['F#4', 66, 0], ['A4', 69, -4],
        ['C5', 72, -8], ['D#5', 75, -8], ['F#5', 78, -5], ['A5', 81, -7],
        ['C6', 84, -8], ['D#6', 87, -12], ['F#6', 90, -13], ['A6', 93, -12],
        ['C7', 96, -17],
      ].map(([file, midi, tune]) => ({ file, midi, tune })),
    },
  },
  {
    // Upright Piano KW (the user, 2026-12-07): a Kawai upright in a living room, recorded by FreePats
    // (github.com/freepats/upright-piano-KW, CC0 public domain). Its soft layer (velocity up to 80):
    // every third key A0 to C8. The FLACs, renamed D# → Ds, are in piano_samples/upright-kw/
    // (git-ignored; the clone is piano_samples/upright-piano-KW/). Below A4 each note loops while
    // held and three are darkened, both as its SFZ has them; the SFZ's release is 0.6 s.
    // No partials of its own: until the files are in, the Grand Piano's stand in.
    id: 'upright',
    name: 'Upright Piano KW',
    sampled: {
      base: '/piano_samples/upright-kw/',
      suffix: 'vL',
      ext: 'flac',
      rate: 44100,
      release: 0.6,
      gain: 0.55, // its notes peak at full scale
      // [file, midi, loop start and end (frames), low-pass cutoff (Hz)]
      notes: [
        ['A0', 21, 244730, 333808], ['C1', 24, 325127, 471187], ['D#1', 27, 412198, 566248], ['F#1', 30, 335793, 486976],
        ['A1', 33, 348550, 524031], ['C2', 36, 397535, 510386], ['D#2', 39, 425067, 585179], ['F#2', 42, 327987, 438561],
        ['A2', 45, 240292, 361157], ['C3', 48, 137735, 212674, 2500], ['D#3', 51, 188513, 255624, 1500], ['F#3', 54, 134294, 213980],
        ['A3', 57, 173690, 283676], ['C4', 60, 199374, 354248, 2200], ['D#4', 63, 111422, 184757], ['F#4', 66, 151730, 255601],
        ['A4', 69], ['C5', 72], ['D#5', 75], ['F#5', 78], ['A5', 81], ['C6', 84], ['D#6', 87], ['F#6', 90],
        ['A6', 93], ['C7', 96], ['D#7', 99], ['F#7', 102], ['A7', 105], ['C8', 108],
      ].map(([file, midi, start, end, cutoff]) => ({ file, midi, ...(start && { loop: [start, end] }), ...(cutoff && { cutoff }) })),
    },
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

export const instrumentById = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));
