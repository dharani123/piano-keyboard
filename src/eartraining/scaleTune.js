// Play it back in All Twelve Keys (the user, 2026-12-08): every tune is in one major or (natural)
// minor scale, on any of the 12 keys, and the lesson names the scale, so the 12 keys come down
// to the scale's 7. The tune is made by melody.js on the scale's degrees (it treats C D E F G A B C+
// as degrees 1 to 8, so its leaning to Sa Ga Pa becomes a lean to the scale's home chord), then
// set on the scale's notes and placed where the keys can play it.
import { melodies } from './melody.js';
import { MAJOR_ROOTS, MINOR_ROOTS, placeScale } from '../scales/curriculum.js';
import { playable } from '../data/keymap.js';

const DEGREES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
export const STEPS = { major: [0, 2, 4, 5, 7, 9, 11, 12], minor: [0, 2, 3, 5, 7, 8, 10, 12] };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// The layout for a scale: the same as the Scales tab's (placeScale, the user, 2026-12-08),
// where the scale fits from its root up to the root an octave higher: C to F in the normal
// layout, B from the low B on `A`, F♯ with the keys slid up, G to B♭ an octave lower with the
// keys slid down. (Before, the same day: the root always on `S`, or `E` when black.)
// The tune goes up from the root like Sa to upper Sa, never folded under it.
export function rootPlace(root) {
  const { shift, low } = placeScale(root);
  return { shift, tonic: low };
}

// A pitch (semitones from middle C) as a note name for parseNotes: 'B-', 'C', 'D+'
export const noteName = p => NAMES[((p % 12) + 12) % 12] + (p >= 12 ? '+' : p < 0 ? '-' : '');
export const scaleName = (root, quality) => `${(quality === 'major' ? MAJOR_ROOTS : MINOR_ROOTS)[root]} ${quality}`;

// One tune of `n` notes: { names, group, layout, tonic (the root's pitch from middle C), scale, scaleKeys } (scaleKeys: the scale's seven semitones, 0 to 11, for the keys to light up). The scale is drawn first (all 24 as often),
// then tunes until one fits the keys of its layout (`layout`, a shift for piano.setLayout).
export function scaleTune(n, random = Math.random, avoid, gen = melodies) {
  const root = Math.floor(random() * 12);
  const quality = random() < 0.5 ? 'major' : 'minor';
  const { shift, tonic } = rootPlace(root);
  const keys = playable(shift);
  for (;;) {
    const [{ names: degrees, group }] = gen(DEGREES, n, 1, random);
    const pitches = degrees.map(d => tonic + STEPS[quality][DEGREES.indexOf(d)]);
    if (!pitches.every(p => keys.has(p))) continue;
    const names = pitches.map(noteName);
    if (names.join() === avoid) continue;
    return { names, group, layout: shift, tonic, scale: scaleName(root, quality), scaleKeys: STEPS[quality].slice(0, 7).map(s => (root + s) % 12) };
  }
}

// `count` tunes, never the same twice running
// `make`: scaleTune or hiddenScaleTune; `gen`: melodies, or stepMelodies for Only repeat/steps
export function scaleTunes(n, count, random = Math.random, make = scaleTune, gen = melodies) {
  const tunes = [];
  while (tunes.length < count) tunes.push(make(n, random, tunes.at(-1)?.names.join(), gen));
  return tunes;
}

// All Twelve Keys with Scales unticked (the user, 2026-12-08): every tune is still in one major or
// minor scale, made on its degrees like scaleTune so it sounds good, but the scale isn't named or lit
// and the keys stay in the normal layout. The tune sits by Sa: on its root or the root an octave
// down, whichever keeps it inside Sa to upper Sa (else inside the normal layout's keys, B3 to F5).
// { names, group, scale }
export function hiddenScaleTune(n, random = Math.random, avoid, gen = melodies) {
  const root = Math.floor(random() * 12);
  const quality = random() < 0.5 ? 'major' : 'minor';
  const keys = playable(0);
  for (;;) {
    const [{ names: degrees, group }] = gen(DEGREES, n, 1, random);
    const steps = degrees.map(d => STEPS[quality][DEGREES.indexOf(d)]);
    const places = [root, root - 12].map(t => steps.map(s => t + s)).filter(ps => ps.every(p => keys.has(p)));
    const pitches = places.find(ps => ps.every(p => p >= 0 && p <= 12)) ?? places[0];
    if (!pitches) continue;
    const names = pitches.map(noteName);
    if (names.join() === avoid) continue;
    return { names, group, scale: scaleName(root, quality) };
  }
}
