// Play it back in All Twelve Keys (the user, 2026-12-08): every tune is in one major or (natural)
// minor scale, picked at random and not named. (A Scales checkbox that named the scale, lit its keys
// and slid the keys to fit it, and an Only repeat/steps checkbox, were added and removed the same
// day, the user.)
import { melodies } from './melody.js';
import { MAJOR_ROOTS, MINOR_ROOTS } from '../scales/curriculum.js';

const DEGREES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'];
export const STEPS = { major: [0, 2, 4, 5, 7, 9, 11, 12], minor: [0, 2, 3, 5, 7, 8, 10, 12] };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// A pitch (semitones from middle C) as a note name for parseNotes: 'B-', 'C', 'D+'
export const noteName = p => NAMES[((p % 12) + 12) % 12] + (p >= 12 ? '+' : p < 0 ? '-' : '');
export const scaleName = (root, quality) => `${(quality === 'major' ? MAJOR_ROOTS : MINOR_ROOTS)[root]} ${quality}`;

// `count` tunes, never the same twice running
// `top`: the highest note, in semitones from Sa (12 = upper Sa; 16 = upper Ga, the user, 2026-12-14)
export function scaleTunes(n, count, random = Math.random, top = 12, starts) {
  const tunes = [];
  while (tunes.length < count) tunes.push(hiddenScaleTune(n, random, tunes.at(-1)?.names.join(), top, starts));
  return tunes;
}

// All Twelve Keys (the user, 2026-12-08): every tune is in one major or minor scale that isn't
// named or lit, in the normal layout, with every note from lower Sa to upper Sa,
// C4 to C5. The scale's notes in that range are written out low to high, so the scale is inverted
// to fit (G major: C D E F♯ G A B C'), and melody.js makes the tune over them like over a unit's
// swaras (the user's idea, 2026-12-08; before, the same day: tunes made from the root, then moved
// to fit). The notes go to melody.js named by their scale degree (degree 1 as C, 3 as E, 5 as G, 7 as
// B, as in C major), so its lean to the home chord and its Ni-to-Sa pull follow the scale: G major's
// C D E F♯ G A B C' are named F G A B C+ D E F+.
// `top` widens the range past upper Sa (Sa to upper Ga, 16, the user, 2026-12-14); every label is
// then still one note: each repeat of a degree an octave up gets one more +.
// { names, group, scale }
export function scalePool(root, quality, top = 12) {
  const pitches = Array.from({ length: top + 1 }, (_, p) => p).filter(p => STEPS[quality].includes((p - root + 12) % 12));
  const degreeOf = p => DEGREES[STEPS[quality].indexOf((p - root + 12) % 12)];
  const firstHome = pitches.findIndex(p => degreeOf(p) === 'C');
  const labels = pitches.map((p, i) => {
    const name = degreeOf(p);
    const below = pitches.slice(0, i).filter(q => (q - p) % 12 === 0).length; // the same note lower down
    // the home note: C+ when a Ni sits under it
    const ups = below + (name === 'C' && firstHome > 0 ? 1 : 0);
    return (name === 'C' ? 'C' : name) + '+'.repeat(ups);
  });
  return { pitches, labels };
}
export function hiddenScaleTune(n, random = Math.random, avoid, top = 12, starts) {
  const root = Math.floor(random() * 12);
  const quality = random() < 0.5 ? 'major' : 'minor';
  const { pitches, labels } = scalePool(root, quality, top);
  for (;;) {
    const [{ names: degrees, group }] = melodies(labels, n, 1, random, starts);
    const names = degrees.map(d => noteName(pitches[labels.indexOf(d)]));
    if (names.join() === avoid) continue;
    // `steps`: the scale's notes as semitones from C (0..11), for lighting its keys once the tune is found
    return { names, group, scale: scaleName(root, quality), steps: STEPS[quality].slice(0, 7).map(x => (x + root) % 12) };
  }
}
