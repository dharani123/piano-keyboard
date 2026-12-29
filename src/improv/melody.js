// Generated melodies for the Improv tab (the user, 2026-12-09): a tune of `n` notes in the picked
// scale, over every key of it on the row (the user, 2026-12-23, so tunes can go below Sa and above
// upper Sa; root to upper root before), made the way Play it back's tunes are (eartraining/melody.js, over the
// scale's degrees so it leans to the home chord) with a rhythm from eartraining/rhythm.js. It can
// then get a new rhythm (same notes, same order), a new order (same notes, same rhythm), or both.
// A melody: { pitches (semitones from middle C), starts (in beats), group (its motif's length, if any),
// turns (where its small turns begin, if any) }
import { melodies } from '../eartraining/melody.js';
import { rhythm } from '../eartraining/rhythm.js';
import { playable } from '../data/keymap.js';

const DEGREES = ['C', 'D', 'E', 'F', 'G', 'A', 'B']; // the scale's notes by degree, as melody.js names them
// The scale's notes on its keyboard layout, low to high: { pitches, labels }. A label is the degree,
// with a - for each octave below the root and a + for each above
export function rowPool(scale) {
  const root = scale.pitches[0];
  const steps = scale.pitches.slice(0, 7).map(p => p - root);
  const pitches = [...playable(scale.shift)].filter(p => steps.includes((((p - root) % 12) + 12) % 12)).sort((a, b) => a - b);
  const labels = pitches.map(p => {
    const up = Math.floor((p - root) / 12);
    return DEGREES[steps.indexOf(p - root - 12 * up)] + (up < 0 ? '-' : '+').repeat(Math.abs(up));
  });
  return { pitches, labels };
}
export const MIN_NOTES = 3;
export const MAX_NOTES = 12;
const TRIES = 30;

const same = (a, b) => a.join() === b.join();
const rhythmFor = (n, { group, turns }, random) => rhythm(n, group, random, turns);

// scale: one of SCALES (scales/curriculum.js): { pitches (8, root to upper root), shift (its layout) }
export function makeMelody(scale, n, random = Math.random) {
  const { pitches, labels } = rowPool(scale);
  const [{ names, group, turns }] = melodies(labels, n, 1, random);
  return { pitches: names.map(d => pitches[labels.indexOf(d)]), starts: rhythmFor(n, { group, turns }, random), group, turns };
}

// Same notes in the same order, another rhythm (a different one when there is one)
export function changeRhythm(m, random = Math.random) {
  let starts = m.starts;
  for (let i = 0; i < TRIES && same(starts, m.starts); i++) starts = rhythmFor(m.pitches.length, m, random);
  return { ...m, starts };
}

// The same notes in another order, the same rhythm. The motif and the turns are gone, so later rhythms are plain.
export function changeOrder(m, random = Math.random) {
  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  let pitches = m.pitches;
  for (let i = 0; i < TRIES && same(pitches, m.pitches); i++) pitches = shuffle(m.pitches);
  return { ...m, pitches, group: undefined, turns: undefined };
}

export const changeBoth = (m, random = Math.random) => changeRhythm(changeOrder(m, random), random);

// Events for toStaffRows: each note lasts until the next; the last one rings up to 2 beats,
// to the end of its bar at most (and at least 1 beat).
export function toEvents(m) {
  return m.pitches.map((p, i) => {
    const start = m.starts[i];
    const beats = i < m.pitches.length - 1 ? m.starts[i + 1] - start : Math.max(1, Math.min(2, 4 * Math.ceil((start + 1) / 4) - start));
    const oct = Math.floor(p / 12);
    return { start, beats, notes: [{ semitone: p - 12 * oct, oct }] };
  });
}
